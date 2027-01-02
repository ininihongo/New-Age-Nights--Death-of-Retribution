import {isEdibleFood} from './food-items.mjs';
import {insideMarketZone,civicRetailPrice,civicTownPolicy} from './civic-economy.mjs';
import {COMMODITIES,display} from './rules.mjs';
import {hash,wetPlacementFootprint} from './world.mjs';
import {bindMarketBag,marketMadeAvailable} from './shop.mjs';
import {realmCalendarTime} from './world.mjs';
import {recordMarketTrade} from './market-pricing.mjs';
import {townShift,townEmployment} from './town-shifts.mjs';

const psSellable=new Set(COMMODITIES.filter(k=>k!=='gold'));
const psGap=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
const psGet=(map,id)=>map&&Object.hasOwn(map,id)?map[id]:null;
const psPositive=(bag,k)=>Number.isSafeInteger(bag?.[k])&&bag[k]>0?bag[k]:0;
const psRows=bag=>Object.keys(bag??{}).filter(k=>psSellable.has(k)&&psPositive(bag,k)>0);
const psReply=(ok,message)=>({ok,message});
const psLive=p=>p?.hp>0&&!p.offline&&!p.ghost&&!p.soulForm&&!p.rescue;
const psSameLife=(p,q)=>q?.actor===p?.id&&q?.life===(p?.familyIdentity??p?.life??0);
const psWallet=n=>psPositive(n.civic?.purse,'gold')>0?n.civic.purse:n.pack??n.civic?.purse??{};
const psJob=(s,p,j)=>j??townEmployment(s,p);
const psOpen=s=>!!townShift(s,'civicMerchant')?.open;
const psTown=(s,j)=>j?.job==='civicMerchant'?psGet(s.buildings,j.flag):null;
const psDepot=b=>b?.hp>0&&!b.buried&&!b.dismantled&&['store','market'].includes(b.type)&&b.stock;
const psReach=(p,b)=>!p.houseRamp&&!Math.round(p.houseHeight??0)&&
 (p.inside===b.id?!['store','market'].includes(b.type)||psGap(p,b)<=(b.radius??1)+.65:!p.inside&&psGap(p,b)<=(b.radius??1)+1.15);
const psSource=(s,p,f)=>Object.values(s.buildings??{}).filter(b=>b.flag===f?.id&&psDepot(b))
 .sort((a,b)=>Number(psRows(b.stock).length>0)-Number(psRows(a.stock).length>0)||Number(b.type==='market')-Number(a.type==='market')||psGap(p,a)-psGap(p,b)||String(a.id).localeCompare(String(b.id)))[0]??null;
const psAvailable=(s,b,k,api)=>Math.max(0,Math.min(psPositive(b.stock,k),marketMadeAvailable(s,b,k)-Math.max(0,psPositive(b.stock,k)-api.freeAt(s,b,k))));
function psSlot(s,p,f,api){
 const pts=f.marketZone?.points;
 if(!pts?.length||p.inside||p.fortWall||!insideMarketZone(f.marketZone,p.x,p.y))return null;
 const claims=Object.values(s.playerMarketShifts??{}).filter(q=>q.open);
 const sellers=Object.values(s.people??{}).filter(n=>n.flag===f.id&&n.civicStall&&!n.civicStall.counter).map(n=>n.civicStall);
 const codes=[...claims,...sellers];
 return (f.marketZone.slots??[]).filter(q=>psGap(p,q)<=2.35&&!wetPlacementFootprint(s,q.x,q.y,.68)&&
   !codes.some(a=>psGap(a,q)<1.45)&&(!api?.clear||api.clear(s,q))).sort((a,b)=>psGap(p,a)-psGap(p,b))[0]??null;
}
export function playerStallLoad(s,p){
 if(!s?.playerStallsVersion||!p)return null;
 if(s.sneakServerView)return p.stallFreight??null;
 const q=psGet(s.playerMarketShifts,p.role);
 return psSameLife(p,q)&&q&&!q.open?q.stock:null;
}
export function vendorTownGoal(s,p,employment){
 const j=psJob(s,p,employment),f=psTown(s,j),q=psGet(s.playerMarketShifts,p?.role);
 if(!s.playerStallsVersion||!f?.marketZone?.points?.length||f.hp<=0)return null;
 if(q?.open)return {x:q.x,y:q.y,label:'Tend your market stall',phase:'market',kind:'market',id:f.id};
 if(q&&psRows(q.stock).length&&psOpen(s)){
  const slot=psSlot(s,p,f)??(f.marketZone.slots??[]).slice().sort((a,b)=>psGap(p,a)-psGap(p,b))[0];
  return slot?{x:slot.x,y:slot.y,label:'Set up your stall (E)',phase:'work',kind:'market',id:f.id}:null;
 }
 const supply=psGet(s.buildings,q?.source),b=psDepot(supply)?supply:psSource(s,p,f);
 const returning=!!q&&psRows(q.stock).length>0&&!psOpen(s);
 return b?{x:b.x,y:b.y,label:returning?'Return unsold goods (E)':'Collect goods for your stall (E)',phase:returning?'deliver':'work',kind:returning?'marketReturn':'marketStock',id:b.id}:null;
}
function psLeaveCustomer(s,q,wait=9){
 const n=psGet(s.people,q.customer?.id);
 if(n){
  delete n.playerMarketCustomer;n.playerMarketNext=s.time+wait;
  if(q.customer.phase==='offer'&&Number.isFinite(q.x+q.y)){
   const x=n.x-q.x,y=n.y-q.y,length=Math.hypot(x,y)||1;
   n.playerMarketExit={x:n.x+(x/length||1)*1.6,y:n.y+y/length*1.6,until:s.time+2};
  }
 }
 delete q.customer;
 q.next=s.time+3;
}
function psFold(s,p,q){
 psLeaveCustomer(s,q);
 q.open=false;delete q.x;delete q.y;
 if(p)delete p.marketStallOpen;
}
export function closePlayerStall(s,p){
 const q=psGet(s.playerMarketShifts,p?.role);if(q?.open)psFold(s,p,q);
}
function psEmpty(s,p,q,api){
 const b=psGet(s.buildings,q.source);
 const dest=psDepot(b)&&b.flag===q.flag?b:psSource(s,q.last??p??{x:0,y:0},psGet(s.buildings,q.flag));
 bindMarketBag(q);
 if(dest){
  bindMarketBag(dest,dest.stock);
  for(const k of psRows(q.stock))api.shift(q.stock,dest.stock,k,Math.floor(api.storeRoom(s,dest,k)));
 }
 const remains=psRows(q.stock);
 if(!remains.length)return true;
 const last=q.last??p;
 if(!last||!Number.isFinite(last.x+last.y))return false;
 const pile=api.drop(s,last,q.stock,q.flag);
 if(!pile)return false;
 q.stock={};delete q.marketOrigins;
 return true;
}
export function tickPlayerStalls(s,active,api){
 if(!s.playerStallsVersion||!s.playerMarketShifts)return;
 for(const [role,q] of Object.entries(s.playerMarketShifts)){
  const p=psGet(s.players,role),j=psJob(s,p?.offline?{...p,offline:false}:p),f=psTown(s,j);
  if(psSameLife(p,q)&&p?.rescue){psFold(s,p,q);continue;}
  if(!psSameLife(p,q)||p?.hp<=0&&!p?.rescue||f?.id!==q.flag||f.hp<=0){
   psFold(s,p,q);
   if(psEmpty(s,p,q,api))delete s.playerMarketShifts[role];
   continue;
  }
  if(!q.open){
   if(!psDepot(psGet(s.buildings,q.source))){
    const replacement=psSource(s,p,f);
    if(replacement)q.source=replacement.id;
    else if(psEmpty(s,p,q,api))delete s.playerMarketShifts[role];
   }
   continue;
  }
  if(!active.includes(Number(role))||!psLive(p)||!psOpen(s)||!f.marketZone?.points?.length||p.lastHurt>(q.opened??-Infinity)||
     psGap(p,q)>3||wetPlacementFootprint(s,q.x,q.y,.68)){
   psFold(s,p,q);continue;
  }
  if(q.customer){
   const n=psGet(s.people,q.customer.id);
   if(!n||n.hp<=0||n.flag!==q.flag||q.customer.until<=s.time||n.combat||n.sheltering||
      q.customer.phase==='offer'&&psGap(n,p)>2.35)psLeaveCustomer(s,q);
   continue;
  }
  if((q.next??0)>s.time)continue;
  q.next=s.time+4;
  const goods=psRows(q.stock);if(!goods.length)continue;
  const people=Object.values(s.people??{}).filter(n=>n.hp>0&&n.flag===q.flag&&n.settled&&!n.child&&!n.party&&!n.unit&&!n.watch&&
   !n.advisor&&!n.leader&&!n.event&&!n.messenger&&!n.combat&&!n.sheltering&&!n.civicStall&&!n.industryCargo&&!n.bodyCarry&&
   !n.construction&&!n.roadJob&&!n.answerDoor&&!n.talking&&!n.playerMarketCustomer&&(n.playerMarketNext??0)<=s.time&&psPositive(psWallet(n),'gold')>0&&psGap(n,p)<18);
  people.sort((a,b)=>psGap(a,p)-psGap(b,p)||String(a.id).localeCompare(String(b.id)));
  for(const n of people.slice(0,12)){
   const wish=goods.filter(k=>psPositive(psWallet(n),k)+psPositive(n.householdGoods,k)<2&&
      civicRetailPrice(s,k,q.flag)<=psPositive(psWallet(n),'gold'));
   if(!wish.length)continue;
   wish.sort((a,b)=>Number(b==='water'||isEdibleFood(b))-Number(a==='water'||isEdibleFood(a))||a.localeCompare(b));
   const k=wish[0],seed=hash(s.seed,n.x,n.y,771),fair=civicRetailPrice(s,k,q.flag);
   n.playerMarketCustomer=Number(role);
   q.customer={id:n.id,request:++s.serial,item:k,phase:'approach',until:s.time+14,max:Math.min(psPositive(psWallet(n),'gold'),Math.max(fair,Math.floor(fair*(1+seed*.45))))};
   break;
  }
 }
}
export function tickPlayerMarketPatron(s,n,dt,api){
 const role=n.playerMarketCustomer;
 if(!role){
  const exit=n.playerMarketExit;
  if(!exit)return false;
  if(exit.until<=s.time||n.combat||n.sheltering||(api.clear&&!api.clear(s,exit))||api.walk(s,n,exit,dt,2.6)){
   delete n.playerMarketExit;return false;
  }
  return true;
 }
 const p=psGet(s.players,role),q=psGet(s.playerMarketShifts,role),c=q?.customer;
 if(!psLive(p)||!q?.open||!c||c.id!==n.id||c.until<=s.time||n.combat||n.sheltering){
  if(c?.id===n.id)psLeaveCustomer(s,q);else delete n.playerMarketCustomer;
  return false;
 }
 if(psGap(n,p)>1.6||n.inside){
  // Stop on the public side of the prop. The customer must physically approach.
  const a=p.x-q.x,b=p.y-q.y,m=Math.hypot(a,b)||1;
  const approach={x:p.x+a/m*.92-b/m*.53,y:p.y+b/m*.92+a/m*.53};
  api.walk(s,n,approach,dt,2.65);
  return true;
 }
 if(c.phase==='approach'){
  c.phase='offer';c.until=s.time+35;
  api.say?.(s,n,'Do you have any '+display(c.item).toLowerCase()+' for sale?');
 }
 api.face?.(n,p);
 return true;
}
export function playerStallView(s,p,api){
 if(!s?.playerStallsVersion||!p)return null;
 if(s.sneakServerView)return s.playerStallCard??null;
 const j=psJob(s,p),f=psTown(s,j),q=psGet(s.playerMarketShifts,p.role);
 if(!psLive(p)||!f||f.hp<=0||!f.marketZone?.points?.length)return null;
 const source=q?psGet(s.buildings,q.source):psSource(s,p,f);
 const reachable=psDepot(source)&&psReach(p,source);
 const open=!!q?.open,time=psOpen(s),c=q?.customer;
 const stock=Object.fromEntries(psRows(q?.stock).map(k=>[k,psPositive(q.stock,k)]));
 const request=open&&c?.phase==='offer'&&c.until>s.time&&psGap(psGet(s.people,c.id),p)<=2.35?
   {id:c.id,request:c.request,name:s.people[c.id].name,item:c.item,asking:civicRetailPrice(s,c.item,q.flag)}:null;
 return {open,source:source?.id??null,sourceName:source?display(source.type):null,time,reachable,stock,request,
   insideZone:!p.inside&&insideMarketZone(f.marketZone,p.x,p.y),
   supplies:reachable&&!open&&time?psRows(source.stock).filter(k=>psAvailable(s,source,k,api)>0).sort().map(k=>[k,psAvailable(s,source,k,api)]):[]};
}
export function playerStallMarks(s){
 if(s.sneakServerView)return s.playerStallPublic??[];
 return Object.entries(s.playerMarketShifts??{}).filter(([,q])=>q.open).map(([role,q])=>({role:Number(role),x:q.x,y:q.y,phase:'open'}));
}
export function applyPlayerVendor(s,p,a,api){
 if(!s.playerStallsVersion||!psLive(p)||p.rest||p.fortWall||p.bodyCart||p.bodyCarry||p.carryingPlayerRole||p.carryIce)
  return psReply(false,'You cannot tend a market stall right now.');
 let q=psGet(s.playerMarketShifts,p.role);
 if(a.action==='playerStallToggle'&&q?.open){psFold(s,p,q);return psReply(true,'You packed up the stall. Its unsold goods are still with you.');}
 const j=psJob(s,p),f=psTown(s,j);
 if(!f?.marketZone?.points?.length||f.hp<=0)return psReply(false,'You need a Market Stall Vendor job in a settlement with a market zone.');
 if(q&&(!psSameLife(p,q)||q.flag!==f.id))return psReply(false,'Your previous stall goods are still being returned.');
 if(a.action==='playerStallReturn'){
  const source=psGet(s.buildings,q?.source);
  if(!q||q.open||!psDepot(source)||source.flag!==f.id||!psReach(p,source))return psReply(false,'Pack up and return to your supply counter first.');
  bindMarketBag(q);bindMarketBag(source,source.stock);
  let moved=0;
  for(const k of psRows(q.stock))moved+=api.shift(q.stock,source.stock,k,Math.floor(api.storeRoom(s,source,k)));
  if(!psRows(q.stock).length)delete s.playerMarketShifts[p.role];
  return psReply(moved>0,moved?'Returned '+moved+' unsold goods to the counter.':'There is no warehouse space for the unsold goods.');
 }
 if(!psOpen(s))return psReply(false,'Market stalls are closed. Come back during your next work shift.');
 if(a.action==='playerStallStock'){
  const k=a.item,b=q?psGet(s.buildings,q.source):psSource(s,p,f);
  if(q?.open||!psSellable.has(k)||!psDepot(b)||b.flag!==f.id||b.id!==a.id||!psReach(p,b))
   return psReply(false,'Collect sale goods at your own settlement’s supply counter.');
  const amount=Math.min(Number.isSafeInteger(a.qty)?Math.min(12,a.qty):1,psAvailable(s,b,k,api),Math.floor(api.packRoom(s,p,k)));
  if(!(amount>0))return psReply(false,'Those goods are reserved, sold out, or too heavy for you to carry.');
  if(!q)q=(s.playerMarketShifts??={})[p.role]={actor:p.id,life:p.familyIdentity??p.life??0,source:b.id,flag:f.id, stock:{}};
  bindMarketBag(q);bindMarketBag(b,b.stock);
  const moved=api.shift(b.stock,q.stock,k,amount,q.flag,realmCalendarTime(s));
  q.last={x:p.x,y:p.y};
  return psReply(moved>0,moved?'Loaded '+moved+' '+display(k).toLowerCase()+' for your stall.':'No goods were moved.');
 }
 if(a.action==='playerStallToggle'){
  if(!q||!psRows(q.stock).length)return psReply(false,'Stock up at the market’s supply counter before setting up your stall.');
  const slot=psSlot(s,p,f,api);
  if(!slot)return psReply(false,'Stand at an empty, dry stall space inside the market zone.');
  q.x=slot.x;q.y=slot.y;q.open=true;q.opened=s.time;q.next=s.time+.3;
  q.last={x:p.x,y:p.y};p.marketStallOpen=true;p.goal=null;p.task=null;p.guardHeld=false;
  api.announce?.(s,p,'Market stall open! Goods for sale.');
  return psReply(true,'Your stall is open. Offer a price when a customer approaches, or press E to pack up.');
 }
 if(a.action!=='playerStallReply'||!q?.open)return psReply(false,'Open your stall first.');
 const c=q.customer,n=psGet(s.people,c?.id);
 if(!n||n.hp<=0||n.flag!==q.flag||n.combat||n.inside||c.phase!=='offer'||c.until<=s.time||a.id!==n.id||a.request!==c.request||
    n.playerMarketCustomer!==p.role||psGap(n,p)>2.35||psPositive(q.stock,c.item)<1)
  return psReply(false,'That customer has already left or the item is no longer available.');
 const price=a.price;
 if(a.choice!=='deny'&&(a.choice!=='offer'||!Number.isSafeInteger(price)||price<1||price>999))return psReply(false,'Name a price between 1 and 999 gold.');
 psLeaveCustomer(s,q);
 if(a.choice==='deny'){
  api.say?.(s,n,'I’ll try somewhere else, then.');
  return psReply(true,'You turned '+n.name+' away.');
 }
 const purse=psWallet(n);
 if(price>c.max||price>psPositive(purse,'gold')){
  api.say?.(s,n,'That’s more than I’m willing to pay.');
  return psReply(true,n.name+' declined your price. No goods or gold changed hands.');
 }
 const source=psGet(s.buildings,q.source),bank=Object.values(s.buildings??{}).find(b=>b.flag===q.flag&&b.type==='bank'&&b.hp>0&&!b.buried),
 till=bank?.stock??(psDepot(source)?source.stock:null);
 if(!till)return psReply(false,'There is nowhere safe to pay the settlement. Pack up and return the goods.');
 bindMarketBag(q);bindMarketBag(n,purse);
 if(marketMadeAvailable(s,q,c.item,q.flag)<=0||api.shift(q.stock,purse,c.item,1,q.flag,realmCalendarTime(s))!==1)return psReply(false,'That item is no longer available.');
 const rate=civicTownPolicy(f).vendorCommission,owed=(j.marketCommission??0)+rate;
 j.marketCommission=owed%100;
 const pay=Math.min(price,Math.floor(owed/100));
 if(pay)api.shift(purse,p.pack,'gold',pay);
 api.shift(purse,till,'gold',price-pay);
 recordMarketTrade(s,q.flag,'buy',c.item,1);
 api.say?.(s,n,'That sounds fair. Thank you!');
 api.note?.(s,'market.player_retail',{flag:q.flag,person:n.id,vendor:p.id,item:c.item,amount:price,commission:pay});
 return psReply(true,n.name+' bought the '+display(c.item).toLowerCase()+' for '+price+'g.'+(pay?' Your commission was '+pay+'g.':''));
}
