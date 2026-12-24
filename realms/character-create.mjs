import {HUMAN_APPEARANCE_OPTIONS,WAYFARER_WARDROBE_OPTIONS,DEFAULT_HUMAN_APPEARANCE,validateHumanAppearance,humanBodyPresentation} from './appearance.mjs';

const wardrobe=[['tunic','Tunic'],['belt','Belt'],['trousers','Trousers'],['boots','Boots']];
const fields=[['hair','Hairstyle'],['hairColor','Hair color'],['head','Head shape'],['eyes','Eye color'],['body','Build'],['height','Height'],['gender','Gender'],['beard','Beard'],['skin','Skin tone'],...wardrobe];
const groups={...HUMAN_APPEARANCE_OPTIONS,...WAYFARER_WARDROBE_OPTIONS};
const fieldDefaults={beard:'none',hairColor:'natural',eyes:'natural',
 ...Object.fromEntries(wardrobe.map(([key])=>[key,groups[key][0].id]))};
const defaults=()=>({...DEFAULT_HUMAN_APPEARANCE});
const contexts={
 solo:'Choose the wayfarer who will begin your solo realm.',
 host:'Choose the wayfarer who will host this campaign.',
 guest:'Choose the wayfarer who will enter this campaign.',
 newLife:'Choose a new wayfarer to enter this same realm. Your previous character’s progress will not carry over.',
};
const node=(doc,tag,props={},text)=>{
 const element=doc.createElement(tag);
 Object.assign(element,props);
 if(text!==undefined)element.textContent=text;
 return element;
};

export function createCharacterCreator({drawPreview,document:doc=document}={}){
 let modal,form,title,context,canvas,swatches,summary,note,frameButton;
 let fieldsByName, beardRow, rosterRow, rosterList, rosterFile, rosterImport, rosterStatus, nameRow, nameInput, options, choices=[], importCopy=null, named=false;
 let pending=null,returnTo=null,angle=.32,portrait=false,lastFrame='';
 function draft(){
  const data=Object.fromEntries(fields.map(([field])=>[field,field==='height'?Number(fieldsByName[field].value):fieldsByName[field].value]));
  if(humanBodyPresentation(data.gender)!=='male')delete data.beard;
  for(const field of ['hairColor','eyes'])if(data[field]==='natural')delete data[field];
  for(const [field] of wardrobe)if(data[field]===fieldDefaults[field])delete data[field];
  return validateHumanAppearance(data);
 }
 function refresh(){
  const appearance=draft();
  if(!appearance)return;
  beardRow.hidden=humanBodyPresentation(appearance.gender)!=='male';fieldsByName.beard.disabled=beardRow.hidden;
  const key=JSON.stringify([appearance,angle,portrait]);
  frameButton.setAttribute('aria-pressed',String(portrait));
  if(key!==lastFrame){
   lastFrame=key;
   try{canvas.hidden=!(typeof drawPreview==='function'&&drawPreview(canvas,appearance,angle,portrait)!==false);}
   catch{canvas.hidden=true;}
   note.hidden=!canvas.hidden;
  }
  const selected=field=>groups[field].find(o=>o.id===(appearance[field]??fieldDefaults[field]));
  for(const [field,swatch] of Object.entries(swatches))swatch.style.backgroundColor=selected(field)?.color??'transparent';
  summary.textContent=[selected('height')?.label,selected('body')?.label,selected('hair')?.label,selected('beard')?.id!=='none'?selected('beard')?.label:null].filter(Boolean).join(' · ');
 }
 function write(value){
  for(const [field] of fields)fieldsByName[field].value=String(value[field]??fieldDefaults[field]??'');
  refresh();
 }
 function finish(value){
  if(!pending)return;
  const resolve=pending,trigger=returnTo;
  pending=returnTo=null;
  if(modal.open)modal.close();
  if(!value&&trigger?.isConnected)trigger.focus({preventScroll:true});
  resolve(value);
 }
 function create(){
  const el=(tag,props,text)=>node(doc,tag,props,text);
  modal=el('dialog',{id:'characterCreator',className:'character-create'});
  modal.setAttribute('aria-labelledby','characterCreatorTitle');
  modal.setAttribute('aria-describedby','characterCreatorContext characterCreatorPermanent');
  form=el('form',{className:'character-create-form'});
  const heading=el('div',{className:'character-create-header'});
  title=el('h2',{id:'characterCreatorTitle'},'Create your hero');
  context=el('p',{id:'characterCreatorContext'});
  heading.append(el('span',{className:'rpg-kicker'},'New Age Nights · Character creation'),title,context);
  const studio=el('figure',{className:'character-create-studio','ariaLabel':'Appearance preview'});
  const backdrop=el('div',{className:'character-create-preview'});
  canvas=el('canvas',{width:360,height:400,className:'character-create-model'});
  canvas.setAttribute('aria-hidden','true');
  note=el('span',{className:'character-create-unavailable',hidden:true},'Model preview unavailable');
  backdrop.append(canvas,note);
  summary=el('figcaption',{className:'character-create-summary'});
  const turn=el('div',{className:'character-create-turn'});
  for(const [sign,label,glyph] of [[-1,'Rotate preview left','↶'],[1,'Rotate preview right','↷']]){
   const button=el('button',{type:'button',className:'character-create-turn-button'},glyph);
   button.setAttribute('aria-label',label);
   button.onclick=()=>{angle=(angle+sign*Math.PI/4+Math.PI*2)%(Math.PI*2);refresh();};
   turn.append(button);
  }
  frameButton=el('button',{type:'button',className:'character-create-frame',id:'characterCreatorPortrait'},'Portrait');
  frameButton.onclick=()=>{portrait=!portrait;refresh();};
  studio.append(backdrop,summary,turn,frameButton);
  options=el('fieldset',{className:'character-create-fields'});
  options.append(el('legend',{},'Appearance'));
  const outfit=el('details',{className:'character-create-outfit'});
  const garments=el('div',{className:'character-create-garments'});
  outfit.append(el('summary',{},'Outfit'),garments);
  fieldsByName={};swatches={};
  for(const [id,label] of fields){
   const row=el('label',{className:'character-create-choice'}),select=el('select',{name:id,id:'heroLook-'+id});
   if(id==='beard')beardRow=row;
   const line=el('span',{className:'character-create-label'},label);
   if(['skin','eyes','hairColor'].includes(id)){
    const swatch=el('span',{className:'character-create-swatch'});swatch.setAttribute('aria-hidden','true');line.append(swatch);swatches[id]=swatch;
   }
   for(const option of groups[id])select.append(el('option',{value:String(option.id),label:option.label},option.label));
   fieldsByName[id]=select;row.append(line,select);
   (WAYFARER_WARDROBE_OPTIONS[id]?garments:options).append(row);
   select.addEventListener('input',refresh);select.addEventListener('change',refresh);
  }
  const main=el('div',{className:'character-create-main'}),extras=el('div',{className:'character-create-extras'});
  const shuffle=el('button',{type:'button',id:'characterCreatorShuffle'},'Randomize');
  const reset=el('button',{type:'button',id:'characterCreatorReset'},'Reset');
  shuffle.onclick=()=>{
   const current=draft(),pick=options=>options[Math.floor(Math.random()*options.length)].id;
   const randomized=Object.fromEntries(fields.map(([id])=>[id,pick(groups[id])]));
   // Never make a randomize press look unresponsive.
   if(fields.every(([id])=>(current?.[id]??fieldDefaults[id])===randomized[id])){
    const hair=HUMAN_APPEARANCE_OPTIONS.hair.filter(o=>o.id!==current.hair);
    randomized.hair=pick(hair);
   }
   write(randomized);
  };
  reset.onclick=()=>{angle=.32;portrait=false;write(defaults());};extras.append(shuffle,reset);options.append(outfit,extras);
  main.append(studio,options);
  const footer=el('div',{className:'character-create-footer'});
  const permanent=el('p',{id:'characterCreatorPermanent'},'Your choices are permanent for this hero once you enter the realm.');
  const actions=el('div',{className:'character-create-actions'});
  const back=el('button',{type:'button',id:'characterCreatorBack'},'Back');
  const enter=el('button',{type:'submit',className:'prim',id:'characterCreatorEnter'},'Enter realm');
  back.onclick=()=>finish(null);actions.append(back,enter);footer.append(permanent,actions);
  rosterRow=el('label',{className:'character-create-choice'},'Living characters');
  rosterList=el('select',{id:'livingCharacters'});rosterList.setAttribute('aria-label','Living characters');rosterRow.append(rosterList);
  rosterList.onchange=()=>{const selected=choices[Number(rosterList.value)-1];options.disabled=!!selected&&!!selected.profile;
   if(selected?.profile?.appearance)write(selected.profile.appearance);if(!selected)write(defaults());
   enter.textContent=selected?'Enter with this character':'Enter realm';
  };
  nameRow=el('label',{className:'character-create-choice'},'Wayfarer name');
  nameInput=el('input',{id:'newWayfarerName',maxLength:30,placeholder:'Wayfarer'});nameRow.append(nameInput);
  rosterImport=el('label',{className:'character-create-choice'},'Import a living character file');
  rosterFile=el('input',{id:'livingCharacterFile',type:'file',accept:'.json,application/json'});
  rosterStatus=el('output',{role:'status'});rosterImport.append(rosterFile,rosterStatus);
  rosterFile.onchange=async()=>{
   const file=rosterFile.files?.[0];if(!file||!importCopy)return;
   try{if(file.size>150000)throw Error();const selected=importCopy(JSON.parse(await file.text()));if(!selected)throw Error();
    const i=choices.findIndex(x=>x.id===selected.id&&x.life===selected.life);
    if(i<0)choices.push(selected);else choices[i]=selected;
    populate(i<0?choices.length:i+1);rosterStatus.textContent='Copy loaded. Only continue if you trust this host.';
   }catch{rosterStatus.textContent='This file is not a usable living character copy.';}
   rosterFile.value='';
  };
  form.append(heading,rosterRow,rosterImport,nameRow,main,footer);modal.append(form);doc.body.append(modal);
  form.addEventListener('submit',event=>{
   event.preventDefault();
   const selected=choices[Number(rosterList.value)-1];
   const appearance=draft();if(appearance)finish(selected?{living:selected}:named?{appearance,name:nameInput.value}:appearance);
  });
  modal.addEventListener('cancel',event=>{event.preventDefault();finish(null);});
  modal.addEventListener('close',()=>{if(!modal.open)finish(null);});
 }
 function populate(index=0){
  rosterList.replaceChildren(node(doc,'option',{value:'0'},'Create a new character'));
  choices.forEach((c,i)=>rosterList.append(node(doc,'option',{value:String(i+1)},c.label)));
  rosterList.value=String(index);rosterList.onchange();
 }
 return {
  get open(){return !!pending;},
  choose({kind='solo',trigger=doc.activeElement,living=null,onImport=null,withName=false,originLabel=''}={}){
   if(pending)return Promise.resolve(null);
   if(!modal)create();
   context.textContent=originLabel?originLabel+' · Customize your appearance below.':(contexts[kind]??contexts.solo);
   angle=.32;portrait=false;lastFrame='';choices=living?[...living]:[];importCopy=onImport;named=withName;
   rosterRow.hidden=!living;rosterImport.hidden=!importCopy;nameRow.hidden=!named;nameInput.value='';rosterStatus.textContent='';populate();
   if(living)options.disabled=false;write(defaults());
   returnTo=trigger;
   return new Promise(resolve=>{
    pending=resolve;modal.showModal();
    (living?rosterList:fieldsByName.hair).focus({preventScroll:true});
   });
  }
 };
}
