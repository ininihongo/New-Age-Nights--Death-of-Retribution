import {display} from './rules.mjs';

export function installPlayerStallPanel(canvas,{read,act,canUse,panelMemory}){
 const doc=canvas.ownerDocument,make=(tag,text)=>{const node=doc.createElement(tag);if(text)node.textContent=text;return node;};
 const panel=make('details'),head=make('summary','Market stall'),content=make('div');
 let stockedCounter=false,prior='',last=0,busy=false,viewKey=null;
 panel.id='playerStallPanel';panel.className='ui-surface player-stall-panel';panel.append(head,content);
 panel.setAttribute('aria-label','Your market stall');panel.hidden=true;panel.open=true;canvas.parentElement.append(panel);
 const capture=panelMemory?.observe(panel,panel,()=>viewKey,()=>null,()=>!panel.hidden);
 const status=make('output');status.setAttribute('role','status');
 const makeButton=(label,handler)=>{
  const b=make('button',label);b.type='button';b.addEventListener('click',handler);return b;
 };
 const send=async(payload,b)=>{
  if(busy||!canUse())return;
  busy=true;
  if(b)b.disabled=true;
  try{await act(payload);}finally{busy=false;if(b?.isConnected)b.disabled=false;last=0;}
 };
 const line=text=>content.append(make('p',text));
 function update(now){
  if(now-last<200)return;last=now;
  const state=read();
  if(panel.hidden&&!stockedCounter&&!state?.open)return;
  if(!state||!state.open&&(!stockedCounter||!state.reachable)){capture?.();panel.hidden=true;stockedCounter=false;prior='';viewKey=null;return;}
  const oldVisible=!panel.hidden;panel.hidden=false;
  const key=JSON.stringify([state.open,state.source,state.stock,state.request,state.supplies]);
  if(prior===key)return;
  const nextView=state.open?'hud:vendorStall':'hud:vendorCounter';
  const same=nextView===viewKey,focused=same&&oldVisible?panelMemory?.capture(viewKey,null,panel,panel,true,true):null;
  if(!same&&viewKey)capture?.();
  viewKey=nextView;prior=key;content.replaceChildren();
  const goods=Object.entries(state.stock??{});
  line(goods.length?goods.map(([k,n])=>n+' '+display(k)).join(' · '):'No sale goods loaded.');
  if(state.open){
   if(state.request){
    const customer=state.request;
    line(customer.name+': “Do you have any '+display(customer.item).toLowerCase()+' for sale?”');
    const row=make('div'),label=make('label','Price (gold) '),price=make('input');
    row.className='player-stall-offer';price.type='number';price.min='1';price.max='999';price.step='1';price.value=String(customer.asking);price.required=true;
    label.append(price);row.append(label,
     makeButton('Offer price',e=>{if(!price.reportValidity())return;
      void send({action:'playerStallReply',choice:'offer',id:customer.id,request:customer.request,price:Number(price.value)},e.currentTarget);}),
     makeButton('Refuse service',e=>void send({action:'playerStallReply',choice:'deny',id:customer.id,request:customer.request},e.currentTarget)));
    content.append(row);
   }else line(goods.length?'Open for business. Customers will walk over to ask for goods.':'Sold out. Pack up to collect more goods.');
   content.append(makeButton('Pack up (E)',e=>void send({action:'playerStallToggle'},e.currentTarget)));
  }else{
   line('Select goods from the '+(state.sourceName??'supply counter').toLowerCase()+'. They stay separate from your own inventory.');
   const rows=make('div');rows.className='player-stall-supplies';
   for(const [item,count] of state.supplies??[]){
    const row=make('div'),label=make('span',display(item)+' · '+count+' available');
    row.append(label,makeButton('Take 1',e=>void send({action:'playerStallStock',id:state.source,item,qty:1},e.currentTarget)),
     makeButton('Take up to 12',e=>void send({action:'playerStallStock',id:state.source,item,qty:12},e.currentTarget)));
    rows.append(row);
   }
   if(!rows.childElementCount)rows.append(make('p',state.time?'No unreserved goods for sale here.':'Return during your scheduled shift to collect goods.'));
   content.append(rows);
   if(goods.length)content.append(makeButton('Return unsold goods',e=>void send({action:'playerStallReturn'},e.currentTarget)));
   content.append(makeButton('Close',()=>{capture?.();panel.hidden=true;stockedCounter=false;prior='';viewKey=null;canvas.focus({preventScroll:true});}));
  }
  content.append(status);
  panelMemory?.restore(viewKey,panel,panel,{liveFocus:focused});
 }
 function interact(){
  const state=read();if(!state||!canUse())return false;
  if(state.open){
   stockedCounter=false;void send({action:'playerStallToggle'}).then(()=>canvas.focus({preventScroll:true}));
   return true;
  }
  if(state.insideZone&&Object.keys(state.stock??{}).length){
   stockedCounter=false;void send({action:'playerStallToggle'});return true;
  }
  if(state.reachable){
   if(stockedCounter){capture?.();viewKey=null;}
   stockedCounter=!stockedCounter;panel.hidden=!stockedCounter;prior='';last=-Infinity;
   if(stockedCounter)update(performance.now());
   return true;
  }
  return false;
 }
 return {element:panel,update,interact,record(message){status.textContent=message??'';}};
}
