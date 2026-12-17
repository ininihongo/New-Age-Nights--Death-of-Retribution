import {POST_REQUESTS,POST_REPLIES} from './postal.mjs';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const opt=(v,name,x)=>'<option value="'+esc(v)+'"'+(v===x?' selected':'')+'>'+esc(name)+'</option>';
const postButton=(name,act,id,extra='')=>'<button type="button" data-act="'+act+'" data-id="'+esc(id)+'" '+extra+'>'+esc(name)+'</button>';
const status={queued:'Waiting for a messenger',transit:'Travelling between offices',sorting:'Waiting for the recipient or local worker',
 delivering:'Out for local delivery',delivered:'Delivered',dead:'Recipient unavailable',undeliverable:'Office unavailable'};
const reasons=n=>(n.request??[]).map(k=>POST_REQUESTS[k]).filter(Boolean).join(', ');
const meeting=n=>n.meeting==='comeHere'?'Please come to my Post Office.':"I'll come to the destination Post Office.";
const draftFor=state=>state.warPostDraft??={to:'',location:'',request:[],meeting:'',text:'',id:'',reply:''};
export function warPostNoteMarkup(n){
 if(!n)return '';
 return '<article class="war-post-note"><h3>'+esc(n.kind==='response'?'Reply from '+n.from:'Note from '+n.from)+'</h3><p><strong>For:</strong> '+esc(n.to)+'<br><strong>'+esc(n.kind==='response'?'In reply to':'Request')+':</strong> '+esc(reasons(n))+(n.kind==='response'?'<br><strong>Response:</strong> '+esc(POST_REPLIES[n.reply]):'<br>'+esc(meeting(n)))+'</p>'+
  (n.meetingPlace?'<p><strong>Meeting place:</strong> '+esc(n.meetingPlace)+'</p>':'')+
  (n.text?'<blockquote style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(n.text)+'</blockquote>':'')+
  (n.respond?'<p class="dim">Speak to a Post Office worker and select this note to write back.</p>':'')+'</article>';
}
function compose(o,state,notes){
 const draft=draftFor(state),contact=o.contacts.find(n=>n.id===draft.to),note=notes.find(n=>n.id===draft.id&&n.respond);
 const makers=notes.filter(n=>n.respond);
 const noteSelect=makers.length?'<label>What are you sending? <select name="id">'+opt('','A new request',draft.id)+
  makers.map(n=>opt(n.id,'Reply to '+n.from+': '+reasons(n),draft.id)).join('')+'</select></label>':'';
 const location=draft.location||contact?.place||'';
 const dispatchFields=note?
   '<p><strong>To:</strong> '+esc(note.from)+'<br><strong>In response to:</strong> '+esc(reasons(note))+'</p><fieldset><legend>Response</legend>'+
     Object.entries(POST_REPLIES).map(([k,v])=>'<label><input type="radio" name="reply" required value="'+k+'"'+(k===draft.reply?' checked':'')+'> '+esc(v)+'</label> ').join('')+'</fieldset>':
   '<label>Person <select name="to" required>'+opt('','Choose a known person',draft.to)+o.contacts.map(n=>opt(n.id,n.name+(n.captain?' (Captain)':''),draft.to)).join('')+'</select></label>'+
   '<label>Location <select name="location" required>'+opt('','Choose the destination Post Office',location)+o.places.map(n=>opt(n.id,n.name,location)).join('')+'</select></label>'+
   '<fieldset><legend>What do you want to meet about?</legend>'+
   Object.entries(POST_REQUESTS).map(([k,v])=>'<label><input type="checkbox" name="request" value="'+k+'"'+(draft.request.includes(k)?' checked':'')+
    (k==='warParty'&&!contact?.captain?' disabled':'')+'> '+esc(v)+'</label> ').join('')+'</fieldset>'+
   '<fieldset><legend>Who should travel?</legend>'+[['comeHere','You come to me'],['comeThere',"I'll come to you"]].map(([k,v])=>
    '<label><input type="radio" required name="meeting" value="'+k+'"'+(k===draft.meeting?' checked':'')+'> '+esc(v)+'</label> ').join('')+'</fieldset>';
 const textNeeded=note?note.fromPlayer:contact?.player;
 return '<h3>'+esc(/post office$/i.test(o.name)?o.name:o.name+' Post Office')+'</h3><p class="dim">A messenger carries this note to the destination office. A local worker delivers it when the recipient is in town.</p>'+
  (!o.staff?'<p>Talk to the Post Office worker when they return to the counter.</p>':'')+
  (!o.contacts.length&&!makers.length?'<p>Meet someone, or ask a resident who you can write to.</p>':'')+
  '<form id="warPostForm" data-office="'+esc(o.id)+'" data-worker="'+esc(o.worker??'')+'" data-reply="'+esc(note?.id??'')+'">'+noteSelect+dispatchFields+
  (textNeeded?'<label>Custom message <textarea name="text" maxlength="360" rows="4" required>'+esc(draft.text)+'</textarea></label>':
   '<p class="dim">NPCs respond to the selected options. Custom text is for player-to-player mail.</p>')+
  '<button class="primary" type="submit"'+(o.staff&&(note||o.contacts.length)?'':' disabled')+'>'+(note?'Send response':'Send request')+'</button></form>';
}
export function warPostPanel(data,officeId=null,state={}){
 const d=data??{},o=(d.offices??[]).find(n=>n.id===officeId),rows=d.ledger??[],notes=d.notes??[];
 const out=rows.map(n=>'<p><strong>To '+esc(n.to)+'</strong> · '+esc(reasons(n))+(n.destinationName?' · '+esc(n.destinationName):'')+'<br><small>'+esc(status[n.state]??n.state)+(n.resolution?' · '+esc(n.resolution):'')+'</small></p>').join('');
 return '<section class="war-post">'+(o?compose(o,state,notes):'<p>Speak to a Post Office worker to write a request or answer a note.</p>')+
  '<details'+(!o?' open':'')+'><summary>Sent mail ('+rows.length+')</summary>'+(out||'<p class="dim">No sent mail.</p>')+'</details>'+
  (notes.length?'<details><summary>Notes in your inventory ('+notes.length+')</summary>'+notes.map(n=>'<p>'+esc(n.from)+' · '+esc(reasons(n))+' '+postButton('Use note','warPostUseNote',n.id)+(o&&n.respond?' '+postButton('Reply to this note','warPostPickNote',n.id):'')+'</p>').join('')+'</details>':'')+'</section>';
}
export function warPostCaptainMarkup(){return '';}
export function installWarPostUI(node,{context,action,rerender}){
 const remember=(form,state)=>{
  const old=draftFor(state),data=new FormData(form);
  const id=String(data.get('id')??''),to=String(data.get('to')??''),changed=id!==old.id;
  state.warPostDraft={id,to,location:!changed&&to===old.to?String(data.get('location')??''):'',
   request:changed?[]:data.getAll('request').map(String),meeting:changed?'':String(data.get('meeting')??''),
   text:!changed&&to===old.to?String(data.get('text')??''):'',reply:changed?'':String(data.get('reply')??'')};
  return state.warPostDraft;
 };
 for(const event of ['input','change'])node.addEventListener(event,e=>{
  const state=context(),form=e.target?.form;
  if(state?.which!=='posthouse'||form?.id!=='warPostForm')return;
  remember(form,state);
  if(event==='change'&&['id','to'].includes(e.target.name)){
   const field=e.target.name;rerender();
   node.querySelector('#warPostForm [name="'+field+'"]')?.focus({preventScroll:true});
  }
 });
 node.addEventListener('submit',async e=>{
  const state=context(),form=e.target;
  if(state?.which!=='posthouse'||form.id!=='warPostForm')return;
  e.preventDefault();if(state.warPostBusy||!form.checkValidity())return;
  const submit=form.querySelector('[type=submit]'),draft=remember(form,state),target=form.dataset.reply;
  const payload=target?{action:'warPostRespond',id:target,reply:draft.reply,text:draft.text}:
   {action:'warPostSend',to:draft.to,location:draft.location,meeting:draft.meeting,request:draft.request,text:draft.text};
  state.warPostBusy=true;submit.disabled=true;
  try{
   if(await action({...payload,office:form.dataset.office,worker:form.dataset.worker})&&context()===state){
    delete state.warPostDraft;rerender();
   }
  }finally{state.warPostBusy=false;if(submit.isConnected)submit.disabled=false;}
 });
}
