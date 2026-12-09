import {COMMODITIES,display} from './rules.mjs';
import {inspectRealmShop,newShopDraft,SHOP_STACK_LIMIT,realmShopStock,townMarketPriceStock} from './shop.mjs';

const counterItems=COMMODITIES.filter(k=>k!=='gold');
const counterIcons={wood:'▥',stone:'◆',dirt:'◈',ore:'✦',crystal:'✧',fiber:'≋',food:'◉',water:'♧',seed:'♠',arrows:'➶',bolts:'➵'};
const counterEsc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const counterNumber=(bag,key)=>bag?.[key]??0;
const counterCount=d=>Object.values(d).reduce((sum,n)=>sum+n,0);
const counterStep=(step,max)=>step==='stack'?max:Math.min(Number(step),max);
const counterSet=(bag,k,n)=>{if(n>0)bag[k]=n;else delete bag[k];};
const counterToken='application/x-ashen-shop-stack';
function counterQuote(session){
 const out=newShopDraft();
 for(const side of ['buy','sell'])for(const item of Object.keys(session.draft[side]))out[side][item]=session.price(item,side,session.draft[side][item]);
 return out;
}
export function createRealmShopDraft(id){
 return {id,step:'1',draft:newShopDraft(),quote:newShopDraft(),busy:false,dragging:false};
}
export function moveRealmShopStack(session,source,item,amount=session.step){
 if(!session||session.busy||source!=='shelf'&&source!=='pack'||!counterItems.includes(item))return false;
 if(!['1','5','stack'].includes(String(amount)))return false;
 const side=source==='shelf'?'buy':'sell',other=side==='buy'?'sell':'buy',draft=session.draft;
 if(draft[other][item]){
  counterSet(draft[other],item,draft[other][item]-counterStep(amount,draft[other][item]));
  if(!draft[other][item])delete session.quote[other][item];
  else if(session.marketPricing)session.quote[other][item]=session.price(item,other,draft[other][item]);
  return true;
 }
 const max=Math.min(SHOP_STACK_LIMIT,counterNumber(source==='shelf'?session.stock:session.pack,item))-counterNumber(draft[side],item);
 if(max<=0)return false;
 if(!draft[side][item])session.quote[side][item]=session.price(item,side);
 draft[side][item]=counterNumber(draft[side],item)+counterStep(amount,max);
 if(session.marketPricing)session.quote[side][item]=session.price(item,side,draft[side][item]);
 return true;
}
function stackGrid(kind,session){
 const buy=kind==='shelf',section=buy?'Merchant shelf':'Your pack',gold=counterNumber(buy?session.stock:session.pack,'gold');
 const html=counterItems.map(item=>{
  if(session.stallOnlyLockpicks&&item==='lockpick')return '';
  const stagedBuy=counterNumber(session.draft.buy,item),stagedSell=counterNumber(session.draft.sell,item);
  const change=buy?stagedSell-stagedBuy:stagedBuy-stagedSell;
  const quantity=Math.max(0,counterNumber(buy?session.stock:session.pack,item)+change);
  if(!quantity&&!change)return '';
  const canMove=quantity>0;
  const side=buy?'buy':'sell',opposite=buy?'sell':'buy',price=change>0?session.quote[opposite][item]:session.price(item,side);
  const transfer=change>0?'Return':buy?'Stage buying':'Stage selling';
  const label=transfer+' '+display(item)+(quantity>0?' ('+quantity+' in '+section.toLowerCase()+')':'');
  return '<button type="button" class="shop-stack'+(change?' shop-stack-staged':'')+'" data-rshop-command="move" data-rshop-side="'+kind+'" data-rshop-item="'+item+'" aria-label="'+counterEsc(label)+'" draggable="'+(canMove&&!session.busy)+'"'+(!canMove||session.busy?' disabled':'')+'>'+
   '<span aria-hidden="true" class="shop-icon">'+(counterIcons[item]??'◇')+'</span><span class="shop-stack-count">'+quantity+'</span>'+
   '<span class="shop-stack-name">'+counterEsc(display(item))+'</span><small>'+price+' g each'+(change?' · '+(change>0?'+':'')+change+' staged':'')+'</small></button>';
 }).join('');
 return '<section class="shop-side" data-rshop-destination="'+kind+'" aria-label="'+section+'"><h3>'+section+' <span>'+gold+' g</span></h3>'+
  '<div class="shop-grid">'+(html||'<p class="dim">No available stacks.</p>')+'</div></section>';
}
export function renderRealmShop(s,p,t,context,price){
 if(!t||!p||!context)return '<p>The trading counter is unavailable.</p>';
 if(context.shop?.id!==t.id){
  context.shop=createRealmShopDraft(t.id);
  if(['1','5','stack'].includes(context.shopStep))context.shop.step=context.shopStep;
 }
 const session=context.shop;
 if(session.dragging&&session.markup)return session.markup;
 const stock=s.directed?realmShopStock(s,p,t.id):Object.hasOwn(s.known??{},t.id)?s.known[t.id]?.stock:null;
 if(!stock)return '<p>This market has no working local storehouse.</p>';
 const location=s.directed?s.director?.towns?.[t.id]?.flag:t.id;
 const priceStock=s.directed?townMarketPriceStock(s,location)??stock:stock;
 Object.assign(session,{stock,pack:p.pack,stallOnlyLockpicks:s.localDialogue,marketPricing:s.marketEconomy===1,price:(k,side,n)=>price(s,k,side,location,priceStock,n)});
 const {draft,step,busy}=session;
 const dirty=counterCount(draft.buy)+counterCount(draft.sell)>0,status=inspectRealmShop(stock,p.pack,draft,session.price,session.quote);
 const rateChanged=['buy','sell'].some(side=>Object.keys(draft[side]).some(k=>session.quote[side][k]!==session.price(k,side,draft[side][k])));
 const showSide=(side)=>Object.entries(draft[side]).map(([k,n])=>'<button type="button" data-rshop-command="less" data-rshop-side="'+side+'" data-rshop-item="'+k+'" aria-label="Undo 1 '+counterEsc(display(k))+'"'+(busy?' disabled':'')+'>'+counterEsc(display(k))+' × '+n+' <span aria-hidden="true">−</span></button>').join('');
 return session.markup='<section class="shop-counter" aria-label="Trading counter">'+
  '<p class="shop-intro">Trade with <strong>'+counterEsc(t.name??'the merchant')+'</strong>. Tap an item or drag it across. Your basket applies only when you purchase.</p>'+
  (s.localDialogue?'<p class="dim">Goods on this counter come from this settlement’s storehouse. Ask an open stall for lockpicks.</p>':'')+
  '<div class="shop-tools" aria-label="Transfer amount"><b>Move:</b>'+['1','5','stack'].map(k=>'<button type="button" data-rshop-command="step" data-rshop-step="'+k+'" aria-pressed="'+(k===step)+'"'+(busy?' disabled':'')+'>'+(k==='stack'?'Stack':k)+'</button>').join('')+'</div>'+
  '<div class="shop-shelves">'+stackGrid('shelf',session)+stackGrid('pack',session)+'</div>'+
  '<div class="shop-checkout"><div class="shop-basket"><span>Buying</span><div>'+(showSide('buy')||'Nothing yet')+'</div><span>Selling</span><div>'+(showSide('sell')||'Nothing yet')+'</div></div>'+
  '<p role="status" class="shop-status">'+(dirty?(status.ok?(status.net>0?'You pay '+status.net+' gold.':status.net<0?'You receive '+(-status.net)+' gold.':'No gold exchanged.'):counterEsc(status.message)):'Your basket is empty.')+'</p>'+
  '<div class="shop-actions">'+(rateChanged?'<button type="button" data-rshop-command="refresh"'+(busy?' disabled':'')+'>Refresh prices</button>':'')+
  '<button type="button" data-rshop-command="cancel"'+(!dirty||busy?' disabled':'')+'>Cancel basket</button>'+
  '<button type="button" class="prim" data-rshop-command="purchase"'+(!status.ok||busy?' disabled':'')+'>'+(busy?'Purchasing…':'Purchase')+'</button></div></div></section>';
}
export function installRealmShop(root,{getSession,redraw,checkout}){
 let dragging=null;
 const find=(e,selector)=>e.target?.closest?.(selector);
 function redrawAt(data){
  redraw();
  if(!data)return;
  const target=[...root.querySelectorAll('[data-rshop-command]')].find(n=>n.dataset.rshopCommand===data.rshopCommand&&n.dataset.rshopSide===data.rshopSide&&n.dataset.rshopItem===data.rshopItem&&n.dataset.rshopStep===data.rshopStep&&!n.disabled);
  target?.focus({preventScroll:true});
 }
 const unmark=()=>root.querySelectorAll('.shop-drop-target').forEach(el=>el.classList.remove('shop-drop-target'));
 root.addEventListener('click',async e=>{
  const el=find(e,'[data-rshop-command]'),session=getSession();
  if(!el||!session||session.busy)return;
  const d={...el.dataset},command=d.rshopCommand;
  if(command==='step')session.step=d.rshopStep;
  else if(command==='move')moveRealmShopStack(session,d.rshopSide,d.rshopItem);
  else if(command==='less'){
   const side=session.draft[d.rshopSide];
   if(!side||!side[d.rshopItem])return;
   counterSet(side,d.rshopItem,side[d.rshopItem]-1);
   if(!side[d.rshopItem])delete session.quote[d.rshopSide][d.rshopItem];
   else if(session.marketPricing)session.quote[d.rshopSide][d.rshopItem]=session.price(d.rshopItem,d.rshopSide,side[d.rshopItem]);
  }else if(command==='refresh')session.quote=counterQuote(session);
  else if(command==='cancel'){session.draft=newShopDraft();session.quote=newShopDraft();}
  else if(command==='purchase'){
   if(!inspectRealmShop(session.stock,session.pack,session.draft,session.price,session.quote).ok)return;
   session.busy=true;redrawAt(null);
   try{
    if(await checkout({action:'shopCheckout',id:session.id,draft:session.draft,quote:session.quote})){
     session.draft=newShopDraft();session.quote=newShopDraft();
    }
   }finally{
    session.busy=false;if(getSession()===session)redrawAt(d);
   }
   return;
  }else return;
  redrawAt(d);
 });
 root.addEventListener('dragstart',e=>{
  const el=find(e,'[data-rshop-command="move"]'),session=getSession();
  if(!el||el.disabled||!el.draggable||!session||session.busy||!e.dataTransfer)return;
  dragging={source:el.dataset.rshopSide,item:el.dataset.rshopItem,session};session.dragging=true;
  e.dataTransfer.effectAllowed='move';e.dataTransfer.setData(counterToken,session.id);
 });
 root.addEventListener('dragover',e=>{
  const destination=find(e,'[data-rshop-destination]');
  if(!destination||!dragging||dragging.session!==getSession()||destination.dataset.rshopDestination===dragging.source)return;
  e.preventDefault();
  if(e.dataTransfer)e.dataTransfer.dropEffect='move';
  destination.classList.add('shop-drop-target');
 });
 root.addEventListener('dragleave',e=>{
  const destination=find(e,'[data-rshop-destination]');
  if(destination&&!destination.contains(e.relatedTarget))destination.classList.remove('shop-drop-target');
 });
 root.addEventListener('drop',e=>{
  const destination=find(e,'[data-rshop-destination]'),session=getSession(),stack=dragging;
  dragging=null;if(stack)stack.session.dragging=false;unmark();
  if(!destination||!stack||stack.session!==session||destination.dataset.rshopDestination===stack.source)return;
  e.preventDefault();
  if(moveRealmShopStack(session,stack.source,stack.item))redrawAt(null);
 });
 root.addEventListener('dragend',()=>{if(dragging)dragging.session.dragging=false;dragging=null;unmark();});
}

// Caravan quantities are drafts until the market accepts the entire order.
const caravanGoods=COMMODITIES.filter(k=>k!=='gold'),caravanSides=['buy','sell'];
export const MARKET_CARAVAN_MAX=999;
export function caravanQuantity(value){
 const text=String(value??'');
 return /^\d+$/.test(text)?Math.min(MARKET_CARAVAN_MAX,Number(text)):0;
}
export function adjustCaravanOrder(order,side,item,value,op='set'){
 if(!caravanSides.includes(side)||!caravanGoods.includes(item))return false;
 const row=order[side]??={},current=caravanQuantity(row[item]);
 const next=op==='half'?Math.floor(current/2):op==='down'?current-1:op==='up'?current+1:op==='double'?current*2:caravanQuantity(value);
 const n=Math.max(0,Math.min(MARKET_CARAVAN_MAX,next));
 if(n){row[item]=n;delete (order[side==='buy'?'sell':'buy']??={})[item];}
 else delete row[item];
 return n;
}
export function caravanOrderTotals(order,price){
 const sum=side=>Object.entries(order?.[side]??{}).reduce((total,[k,n])=>total+caravanQuantity(n)*price(k,side,caravanQuantity(n)),0);
 return {cost:sum('buy'),credit:sum('sell')};
}
export function caravanOrderStatus(order,price){
 const {cost,credit}=caravanOrderTotals(order,price);
 return 'Buying: '+cost+' gold · Estimated sales: '+credit+' gold';
}
export function renderCaravanOrder(b,stock,gold,order,price){
 const control=(k,side)=>{
  const caption=side==='buy'?'Buy':'Sell',label=caption+' '+display(k);
  const controls=[['half','×0.5','Halve'],['down','−1','Decrease'],['up','+1','Increase'],['double','×2','Double']];
  const btn=([op,symbol,hint])=>'<button type="button" data-caravan-op="'+op+'" data-caravan-side="'+side+'" data-caravan-item="'+k+'" title="'+hint+' '+counterEsc(label.toLowerCase())+'" aria-label="'+hint+' '+counterEsc(label.toLowerCase())+'">'+symbol+'</button>';
  return '<fieldset class="caravan-quantity"><legend>'+caption+' · '+price(k,side,caravanQuantity(order[side]?.[k])||1)+' g each</legend>'+controls.slice(0,2).map(btn).join('')+
   '<input type="text" inputmode="numeric" pattern="[0-9]{1,3}" maxlength="3" autocomplete="off" spellcheck="false" data-caravan-side="'+side+'" data-caravan-item="'+k+'" aria-label="'+counterEsc(label)+' quantity" value="'+caravanQuantity(order[side]?.[k])+'">'+controls.slice(2).map(btn).join('')+'</fieldset>';
 };
 return '<h3>Caravan order</h3><p>Bank: '+gold+' gold. A merchant carries the order to another settlement. Choose Buy or Sell for each resource, not both. Prices may change en route; purchases won’t exceed the quoted rate.</p>'+
  '<form id="tradeform" data-id="'+counterEsc(b.id)+'"><div class="caravan-order-grid">'+caravanGoods.map(k=>
   '<div class="caravan-order-row"><div class="caravan-resource"><strong>'+counterEsc(display(k))+'</strong> <small>('+counterNumber(stock,k)+' stored)</small></div>'+control(k,'buy')+control(k,'sell')+'</div>').join('')+
  '</div><p class="caravan-totals" data-caravan-total aria-live="polite">'+caravanOrderStatus(order,price)+'</p><div class="submitline"><button class="prim">Finalize caravan order</button></div></form>';
}
export function installCaravanOrder(root,{getOrder,price}){
 const find=(e,selector)=>e.target?.closest?.('#tradeform '+selector);
 const paint=(form,input,order)=>{
  for(const field of form.querySelectorAll('input[data-caravan-side]')){
   const {caravanSide,caravanItem}=field.dataset,next=String(order[caravanSide]?.[caravanItem]??0);
   const legend=field.parentElement?.querySelector('legend');
   if(legend)legend.textContent=(caravanSide==='buy'?'Buy':'Sell')+' · '+price(caravanItem,caravanSide,Number(next)||1)+' g each';
   if(field!==input&&field.value!==next)field.value=next;
  }
  form.querySelector('[data-caravan-total]').textContent=caravanOrderStatus(order,price);
 };
 root.addEventListener('input',e=>{
  const input=find(e,'input[data-caravan-side]'),order=getOrder();
  if(!input||!order)return;
  input.value=input.value.replace(/[^0-9]/g,'').slice(0,3);
  adjustCaravanOrder(order,input.dataset.caravanSide,input.dataset.caravanItem,input.value);
  paint(input.form,input,order);
 });
 root.addEventListener('focusin',e=>{
  const input=find(e,'input[data-caravan-side]');if(input?.value==='0')input.select();
 });
 root.addEventListener('focusout',e=>{
  const input=find(e,'input[data-caravan-side]'),order=getOrder();
  if(input&&order)input.value=String(order[input.dataset.caravanSide]?.[input.dataset.caravanItem]??0);
 });
 root.addEventListener('click',e=>{
  const btn=find(e,'button[data-caravan-op]'),order=getOrder();
  if(!btn||!order)return;
  const {caravanSide,caravanItem,caravanOp}=btn.dataset;
  adjustCaravanOrder(order,caravanSide,caravanItem,0,caravanOp);
  paint(btn.form,null,order);
 });
}
