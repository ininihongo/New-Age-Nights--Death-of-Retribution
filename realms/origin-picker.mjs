const origins=Object.freeze([
 Object.freeze({kind:'inhabitant',title:'Inhabit an inhabitant',tag:'Settlement life',copy:'Take over a random worker or soldier. Keep their belongings and place in the world, with the appearance you create.',detail:'Pick up the life of an existing worker or soldier in a settlement. Join their settlement’s faction and local party. You keep what they actually own, including the equipment they already have, and use the appearance you create.'}),
 Object.freeze({kind:'nomad',title:'Join a nomad tribe',tag:'Life on the road',copy:'Enter as your own character in a roaming tribe. Share the captain’s party, gather supplies, and help found a settlement.',detail:'Travel with a captain and share a party with the nomads. Help gather supplies, set up camp and defend the group while it looks for unclaimed land. You can ask the captain to leave the tribe.'}),
 Object.freeze({kind:'wolf',title:'Lone ash wolf',tag:'A fresh start',copy:'Start on your own with the usual new-character supplies. Other Lone Ash Wolves begin a few hexes away in the same wilderness area.'}),
]);
const contexts={
 solo:'Choose how your new character enters this solo realm.',
 host:'Choose how your new character enters the realm you are hosting.',
 guest:'Choose how your new character enters the realm you were invited to.',
};

// A new realm arrival can use a fresh hero or a living copy. Only a true seat resume skips the origin.
export function characterOriginFields(selection){
 if(!origins.some(o=>o.kind===selection?.kind))return {};
 return {origin:selection.kind,...(selection.kind==='wolf'&&selection.nearInviter===true?{nearInviter:true}:{})};
}
export function createOriginPicker(doc=document){
 let dialog,context,options,nearInput,nearRow,back,description,detailTitle,detailCopy,detailChoose,resolveChoice,returnTo,allowNear=false,touchPeek=null;
 const element=(tag,props={},content)=>{const e=doc.createElement(tag);Object.assign(e,props);if(content)e.textContent=content;return e;};
 function preview(sel){
  description.hidden=!sel?.detail;
  detailChoose.hidden=!(sel?.detail&&touchPeek===sel);
  if(sel?.detail){
   detailTitle.textContent=sel.title;
   detailCopy.textContent=sel.detail;
   if(touchPeek===sel)detailChoose.setAttribute('aria-label','Continue with '+sel.title);
  }
 }
 const select=sel=>finish({kind:sel.kind,title:sel.title,nearInviter:sel.kind==='wolf'&&allowNear&&nearInput.checked});
 const finish=choice=>{
  if(!resolveChoice)return;
  const done=resolveChoice,trigger=returnTo;
  resolveChoice=returnTo=null;
  if(dialog.open)dialog.close();
  if(!choice&&trigger?.isConnected)trigger.focus({preventScroll:true});
  done(choice);
 };
 function make(){
  dialog=element('dialog',{id:'originPicker',className:'character-origins'});
  dialog.setAttribute('aria-labelledby','originPickerTitle');
  dialog.setAttribute('aria-describedby','originPickerContext originPickerLivingNote');
  const wrap=element('div',{className:'origin-picker-wrap'});
  const header=element('header',{className:'character-create-header'});
  context=element('p',{id:'originPickerContext'});
  header.append(element('h2',{id:'originPickerTitle'},'Choose your origin'),
   element('span',{className:'rpg-kicker'},'New Age Nights · Origins'),context);
  const cards=element('div',{className:'origin-cards'});
  cards.setAttribute('aria-label','Character origins');
  description=element('section',{id:'originDetail',className:'origin-detail',hidden:true});
  description.setAttribute('aria-labelledby','originDetailTitle');
  detailTitle=element('h3',{id:'originDetailTitle'});
  detailCopy=element('p');
  detailChoose=element('button',{id:'originDetailChoose',type:'button',className:'prim',hidden:true},'Continue with this origin');
  detailChoose.onclick=()=>{if(touchPeek)select(touchPeek);};
  description.append(detailTitle,detailCopy,detailChoose);
  options=origins.map(sel=>{
   const titleId='origin-'+sel.kind+'-title',copyId='origin-'+sel.kind+'-copy',statusId='origin-'+sel.kind+'-status';
   const choose=element('button',{type:'button',className:'origin-card'});
   choose.dataset.origin=sel.kind;
   choose.setAttribute('aria-labelledby',titleId);
   choose.setAttribute('aria-describedby',sel.detail?copyId+' '+statusId:copyId);
   if(sel.detail){
    choose.setAttribute('aria-controls',description.id);
    choose.append(element('span',{id:statusId,className:'origin-development'},'Still in development · feedback appreciated'));
   }
   choose.append(element('span',{className:'origin-kicker'},sel.tag),
    element('strong',{id:titleId},sel.title),element('span',{id:copyId},sel.copy));
   let touch=false;
   choose.onpointerdown=event=>{touch=event.pointerType==='touch';};
   choose.onpointercancel=()=>{touch=false;};
   choose.onpointerenter=event=>{
    if(event.pointerType!=='touch'){touchPeek=null;preview(sel);}
   };
   choose.onfocus=()=>{if(touchPeek!==sel)touchPeek=null;preview(sel);};
   choose.onclick=event=>{
    const fromTouch=event?.pointerType==='touch'||(touch&&event?.detail>0);
    touch=false;
    if(fromTouch&&sel.detail&&touchPeek!==sel){
     touchPeek=sel;preview(sel);description.scrollIntoView({block:'nearest'});return;
    }
    select(sel);
   };
   cards.append(choose);return choose;
  });
  dialog.addEventListener('keydown',event=>{
   const active=doc.activeElement,i=options.indexOf(active);
   if(event.key==='Enter'&&(i>=0||active===back)){
    event.preventDefault();if(!event.repeat)active.click();return;
   }
   if(i<0||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
   const n=event.key==='Home'?0:event.key==='End'?options.length-1:
    (i+options.length+(['ArrowLeft','ArrowUp'].includes(event.key)?-1:1))%options.length;
   event.preventDefault();options[n].focus();
  });
  nearInput=element('input',{type:'checkbox',id:'originNearInviter'});
  nearRow=element('label',{className:'origin-inviter',hidden:true});
  nearRow.append(nearInput,element('span',{},'With Lone ash wolf, start in a settlement near the person who invited me.'));
  const footer=element('footer',{className:'origin-picker-footer'});
  back=element('button',{type:'button',id:'originPickerBack'},'Back');
  back.onclick=()=>finish(null);
  const livingNote=element('div',{id:'originPickerLivingNote'});
  livingNote.append(element('p',{},'Bring a character from another realm: there, open In-game menu → Save → Save living copy. Here, choose any origin, then select that character from Living characters on the next screen. Your living character keeps their portable progress and belongings and enters the origin you picked. Rejoining the same host resumes its latest character and location.'),
   element('p',{},'Moving devices? Use Download living copy in the old realm, then Import a living character file on the next screen.'));
  footer.append(livingNote,back);
  wrap.append(header,cards,nearRow,description,footer);dialog.append(wrap);doc.body.append(dialog);
  dialog.addEventListener('cancel',event=>{event.preventDefault();finish(null);});
  dialog.addEventListener('close',()=>{if(!dialog.open)finish(null);});
 }
 return {
  get open(){return !!resolveChoice;},
  choose({kind='solo',trigger=doc.activeElement,nearInviter=false,prior=null}={}){
   if(resolveChoice)return Promise.resolve(null);
   if(!dialog)make();
   context.textContent=contexts[kind]??contexts.solo;
   allowNear=kind==='guest'&&nearInviter===true;
   nearRow.hidden=!allowNear;nearInput.disabled=!allowNear;
   nearInput.checked=allowNear&&prior?.nearInviter===true;
   returnTo=trigger;
   return new Promise(resolve=>{
    resolveChoice=resolve;touchPeek=null;dialog.showModal();
    const first=options.find(button=>button.dataset.origin===prior?.kind)??options[0];
    preview(origins.find(sel=>sel.kind===first.dataset.origin));
    first.focus({preventScroll:true});
   });
  },
 };
}
