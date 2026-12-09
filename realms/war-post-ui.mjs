import {WAR_POST_ORDERS} from './war-post.mjs';

const wpEsc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const wpStates={outbound:'On the road',awaiting:'Awaiting an answer',returning:'Messenger returning',returned:'Returned',lost:'Messenger lost',cancelled:'Cancelled'};
const wpOption=(value,label,current)=>'<option value="'+wpEsc(value)+'"'+(value===current?' selected':'')+'>'+wpEsc(label)+'</option>';
const wpOfficer=o=>o.name+' · '+o.title+' of '+o.town;
const wpDraft=(state)=>state.warPostDraft??={kind:'direct',order:'reinforce',to:'',target:'',text:''};
const wpSections=(title,summary)=>'<h3>'+wpEsc(title)+'</h3><p class="dim">'+wpEsc(summary)+'</p>';

function wpCompose(office,state){
 const draft=wpDraft(state);
 const military=draft.kind!=='direct';
 const pool=office.people.filter(a=>!military||a.order&&a.relation!=='hostile'&&(draft.kind!=='assemble'||a.captain));
 const target=draft.order==='aidTown'&&draft.kind==='order'?
  {label:'Settlement to aid',options:office.towns}:
  draft.order==='aidCaptain'&&draft.kind==='order'?
   {label:'Captain to aid',options:office.people.filter(n=>n.captain&&n.id!==draft.to&&n.relation!=='hostile')}:null;
 return wpSections(office.name+' Posthouse','Send a messenger on foot. The dispatch is delivered only when they reach the named recipient.')+
  (!office.staff?'<p class="dim">No messenger is at the Posthouse right now. Wait for an assigned worker to return.</p>':'')+
  '<form id="warPostForm" data-office="'+wpEsc(office.id)+'">'+
  '<label>Dispatch type <select name="kind">'+wpOption('direct','Direct message',draft.kind)+wpOption('order','Direct order',draft.kind)+
  wpOption('assemble','Assemble War Party',draft.kind)+'</select></label>'+
  '<label>Deliver to <select name="to" required>'+wpOption('','Select a king or captain',draft.to)+pool.map(a=>wpOption(a.id,wpOfficer(a),draft.to)).join('')+'</select></label>'+
  (!pool.length?'<p class="dim">'+(military?'No eligible officer with a commissioned regiment.':'Meet a king or captain in person first.')+'</p>':'')+
  (draft.kind==='order'?'<label>Order <select name="order">'+Object.entries(WAR_POST_ORDERS).filter(([k])=>k!=='assemble')
   .map(([k,v])=>wpOption(k,v,draft.order)).join('')+'</select></label>':'')+
  (target?'<label>'+wpEsc(target.label)+' <select name="target" required>'+wpOption('','Select',draft.target)+
   target.options.map(v=>wpOption(v.id,v.town?wpOfficer(v):v.name,draft.target)).join('')+'</select></label>':'')+
  (draft.kind==='direct'?'<label>Message <textarea name="text" maxlength="360" rows="4" required>'+wpEsc(draft.text)+'</textarea></label>':
    '<p class="dim">'+(draft.kind==='assemble'?'The captain must gather their regiment and march to your settlement before forming up behind you.':'The officer must accept before the regiment is called. A player in command can accept or decline the dispatch.')+'</p>')+
  '<button class="primary" type="submit"'+(office.staff&&pool.length&&(!target||target.options.length)?'':' disabled')+'>Finalize dispatch</button></form>';
}
function wpLedger(data){
 const rows=data.ledger??[];
 return wpSections('Posthouse ledger','Read dispatches once a messenger reaches you. Replies return with the messenger.')+
  (rows.length?rows.map(mail=>{
   const title=(mail.kind==='direct'?'Direct message':mail.purpose||WAR_POST_ORDERS[mail.order]||'Order')+' · '+(mail.direction==='in'?'From '+mail.from:'To '+mail.to);
   const marker=mail.accept?'Answer requested':mail.direction==='in'?(mail.state==='lost'?'Delivered; messenger lost':'Delivered'):wpStates[mail.state];
   return '<details'+(mail.accept?' open':'')+'><summary>'+wpEsc(title)+' · '+wpEsc(marker??mail.state)+'</summary>'+
    (mail.text?'<p style="white-space:pre-wrap">'+wpEsc(mail.text)+'</p>':'')+
    (mail.resolution?'<p>'+wpEsc(mail.resolution)+'</p>':'')+
    (mail.accept?'<div class="replyChoices"><button type="button" data-act="warPostRead" data-id="'+wpEsc(mail.id)+'" data-mode="accept" data-accept="true">Accept order</button> '+
     '<button type="button" data-act="warPostRead" data-id="'+wpEsc(mail.id)+'" data-mode="decline" data-accept="false">Decline order</button></div>':'')+'</details>';
  }).join(''):'<p class="dim">No dispatches yet.</p>');
}
export function warPostPanel(data,officeId=null,state={}){
 const post=data??{},office=(post.offices??[]).find(o=>o.id===officeId);
 return '<section class="war-post">'+(office?wpCompose(office,state):
  officeId?'<p class="dim">Visit a Posthouse in your settlement to send a dispatch.</p>':'')+wpLedger(post)+'</section>';
}
export function warPostCaptainMarkup(data,actor){
 const row=(data?.companies??[]).find(x=>x.captain===actor||x.hero===actor);
 if(!row)return '';
 return '<div class="replyChoices">'+(row.state==='arrived'&&row.canForm?'<button type="button" data-act="warPostCaptain" data-id="'+wpEsc(row.id)+'" data-mode="follow">Form up behind me</button> ':'')+
  '<button type="button" data-act="warPostCaptain" data-id="'+wpEsc(row.id)+'" data-mode="home">Go home</button></div>'+
  '<p class="dim">Assigned settlement: '+wpEsc(row.home)+'. Go Home returns only this captain and their regiment.</p>';
}
// The surrounding RPG dialog owns ordinary button dispatch and dismissal.
export function installWarPostUI(node,{context,action,rerender}){
 const remember=(form,state)=>{
  const data=new FormData(form);
  const old=wpDraft(state),draft={...old};
  for(const key of ['kind','order','to','target','text'])if(data.has(key))draft[key]=String(data.get(key));
  if(draft.kind!==old.kind||draft.order!==old.order)draft.target='';
  state.warPostDraft=draft;
  return draft;
 };
 node.addEventListener('input',e=>{
  const state=context(),form=e.target?.form;
  if(state?.which==='posthouse'&&form?.id==='warPostForm'&&e.target.name==='text')remember(form,state);
 });
 node.addEventListener('change',e=>{
  const state=context(),form=e.target?.form;
  if(state?.which!=='posthouse'||form?.id!=='warPostForm')return;
  remember(form,state);
  if(!['kind','order','to'].includes(e.target.name))return;
  const name=e.target.name;
  rerender();
  node.querySelector('#warPostForm [name="'+name+'"]')?.focus({preventScroll:true});
 });
 node.addEventListener('submit',async e=>{
  const state=context(),form=e.target;
  if(state?.which!=='posthouse'||form.id!=='warPostForm')return;
  e.preventDefault();
  if(state.warPostBusy||!form.checkValidity())return;
  const submit=form.querySelector('[type=submit]'),draft=remember(form,state);
  state.warPostBusy=true;submit.disabled=true;
  try{
   if(await action({action:'warPostSend',office:form.dataset.office,...draft})&&state===context()){
    delete state.warPostDraft;rerender();
   }
  }finally{state.warPostBusy=false;if(submit.isConnected)submit.disabled=false;}
 });
}
