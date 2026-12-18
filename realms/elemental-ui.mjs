import {resolveElementalOutcome} from './elemental-catalog.mjs';

const COLORS=Object.freeze({
 E:{name:'Earth',domain:'Space',color:'#d4ac74',key:'1'},
 A:{name:'Air',domain:'Time',color:'#c4e2ef',key:'2'},
 F:{name:'Fire',domain:'Death',color:'#ffa47b',key:'3'},
 W:{name:'Water',domain:'Life',color:'#8dd9ff',key:'4'}
});
const ELEMENTS=Object.keys(COLORS);
const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const finite=(value,fallback=0)=>typeof value==='number'&&Number.isFinite(value)?value:fallback;
const dec=(value,d=2)=>Math.floor((Math.max(0,finite(value)))*(10**d))/(10**d);
const costText=value=>String(Math.ceil(Math.max(0,finite(value))*100)/100);
const maxClock=99;
const emptyDraft=()=>({id:null,name:'',elements:[],slot:0,duration:'03'});
const validBookId=id=>typeof id==='string'&&id.length>0&&id.length<=160;
const spellCountLimit=32;
const modeAction='elementalToggle',focusAction='elementalFocusControls';

export function elementalBookAction(id){
 return validBookId(id)?'<button type="button" data-act="elementalOpenGrimoire" data-book="'+esc(id)+'">Open grimoire</button>':'';
}
export function elementalLegacyBookAction(){
 return '<button type="button" data-act="elementalBindLegacyBook">Open as a personal grimoire</button>';
}
export function elementalWritingPreview(elements,duration,view={}){
 const slots=Array.isArray(elements)?elements.filter(k=>ELEMENTS.includes(k)).slice(0,3):[];
 const intended=Math.min(maxClock,Math.max(0,Math.trunc(finite(duration))));
 const activation=Math.max(0,finite(view.activationMana));
 const drain=Math.max(0,finite(view.grimoireManaPerSecond,finite(view.manaPerSecond)));
 const mana=Math.max(0,finite(view.mana));
 const funded=mana>=activation;
 // Never round a funded time up, even if the displayed value would meet a threshold.
 const supported=funded?Math.min(intended,drain>0?(mana-activation)/drain:intended):0;
 const result=resolveElementalOutcome(slots,intended,{focus:'grimoire'});
 const lower=funded?resolveElementalOutcome(slots,supported,{focus:'grimoire'}):null;
 const first=COLORS[slots[0]]?.name??null;
 const eligible=slots.length===3&&slots[2]!==slots[0]&&slots[2]!==slots[1];
 return {intended,supported,cost:activation+intended*drain,result,lower,first,eligible,
  short:!funded||supported<intended,
  label:slots.length>1&&intended<3?'Fails: insufficient channel time.':result?.name||'Unshaped mana',
  warning:slots.length!==3?'A golem requires three ordered cantrips.':
   !eligible?'Cannot create a golem: the third cantrip must differ from both earlier cantrips.':
   intended<20?'This order can create a golem, but only at 20 funded seconds.':null,
  lowerLabel:!funded?'Not enough mana to begin.':
   slots.length>1&&supported<3?'Fails: insufficient funded time.':lower?.name||'Unshaped mana'};
}

export function installElementalUI({
 viewport,view,dispatch,canUse=()=>true,registerPanel,syncLayout,aim=()=>undefined,
 openEditor,closeEditor,focusCasting:requestFocusCasting,attackStart,attackEnd,attackCancel,selectedTarget=()=>null
}){
 const doc=viewport.ownerDocument,win=doc.defaultView;
 const root=doc.createElement('section');root.id='elementalHud';root.className='elemental-hud ui-surface';
 root.setAttribute('aria-label','Elemental casting');root.hidden=true;root.dataset.inPlay='';
 root.innerHTML='<header class="elemental-hud-header"><strong data-elemental-title>Elemental casting</strong><button type="button" data-elemental-fold aria-label="Minimize elemental casting" aria-expanded="true">−</button></header>'+
  '<div class="elemental-hud-content"><div data-elemental-actions-pane class="elemental-actions-pane">'+
  '<div data-elemental-focus hidden class="elemental-readied"></div>'+
  '<div data-elemental-selection hidden><div role="listbox" aria-label="Written spells" aria-keyshortcuts="Space ArrowUp ArrowDown" class="elemental-spells" data-elemental-spells></div>'+
  '<small class="elemental-help">Select a spell, then press Attack. Space casts while this list is focused.</small></div>'+
  '<div data-elemental-cantrips hidden class="elemental-cantrip-controls"></div>'+
  '<div class="elemental-actions" title="Earth draws from nearby ground, Air from breathable space, Fire from a lit flame, and Water from nearby liquid water."><button type="button" data-elemental-attack>Hold to channel</button><button type="button" data-elemental-cancel hidden>Interrupt</button></div>'+
  '<small class="elemental-help" data-elemental-cap></small><small class="elemental-help" data-elemental-cooldown hidden></small>'+
  '<div class="elemental-charge" data-elemental-charge hidden><progress max="20" value="0" aria-label="Funded channel time"></progress><span></span></div>'+
  '<p data-elemental-active class="elemental-active" role="status" aria-live="polite"></p>'+
  '<p data-elemental-queue class="elemental-queue" role="status" aria-live="polite" hidden></p>'+
  '<p data-elemental-last class="elemental-last" role="status" aria-live="polite" hidden></p></div>'+
  '<details class="elemental-golems" data-elemental-golems hidden><summary>Elemental golems</summary><div class="elemental-golem-list"></div></details></div>';
 viewport.append(root);registerPanel?.(root,'elementalCasting');
 const at=q=>root.querySelector(q);
 const title=at('[data-elemental-title]'),fold=at('[data-elemental-fold]'),attack=at('[data-elemental-attack]'),cancel=at('[data-elemental-cancel]'),
  choices=at('[data-elemental-cantrips]'),selection=at('[data-elemental-selection]'),list=at('[data-elemental-spells]'),readied=at('[data-elemental-focus]'),
  cap=at('[data-elemental-cap]'),cooldown=at('[data-elemental-cooldown]'),charge=at('[data-elemental-charge]'),progress=charge.querySelector('progress'),
  timer=charge.querySelector('span'),active=at('[data-elemental-active]'),queue=at('[data-elemental-queue]'),last=at('[data-elemental-last]');
 const castingPane=at('[data-elemental-actions-pane]'),golems=at('[data-elemental-golems]'),golemList=golems.querySelector('.elemental-golem-list');
 let golemListKey='';
 let compact=false;try{compact=win.localStorage.getItem('nan-elemental-hud-minimized')==='1';}catch{}
 let pickedKey='',layoutFocusKey='',press=null,pointerClick=false,editor=null,pendingSelection=null;
 const drafts=new Map();
 const read=()=>view?.()??null;
 const findBook=(v,id)=>v?.books?.find(b=>b.id===id)??null;
 const invoke=(op,fields={})=>dispatch({action:'elemental',op,...fields});
 const can=()=>!!read()&&canUse();
 const write=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
 const hide=(node,value)=>{if(node.hidden!==value)node.hidden=value;};
 const selectedBook=v=>v?.focus==='grimoire'?findBook(v,v.bookId):null;
 const aimNow=()=>{const line=aim?.();return Array.isArray(line)&&line.length===2&&line.every(Number.isFinite)?{aim:line}:{};};
 const startNow=()=>attackStart?attackStart(aimNow().aim):invoke('start',aimNow());
 const start=()=>pendingSelection?pendingSelection.then(ok=>ok!==false&&can()?startNow():false):startNow();
 const stop=()=>attackEnd?attackEnd(aimNow().aim):invoke('release',aimNow());
 const interrupt=()=>attackCancel?attackCancel():invoke('interrupt');
 function configureFold(){
  root.toggleAttribute('data-hud-minimized',compact);
  fold.setAttribute('aria-expanded',String(!compact));
  fold.setAttribute('aria-label',compact?'Expand elemental casting':'Minimize elemental casting');
  fold.title=compact?'Expand elemental casting':'Minimize elemental casting';
  write(fold,compact?'✦':'−');
 }
 configureFold();
 fold.onclick=()=>{compact=!compact;configureFold();try{win.localStorage.setItem('nan-elemental-hud-minimized',compact?'1':'0');}catch{} syncLayout?.();};

 for(const k of ELEMENTS){
  const b=doc.createElement('button');b.type='button';b.dataset.elementalAdd=k;b.dataset.elementalPadControl='';
  b.style.setProperty('--elemental-accent',COLORS[k].color);
  b.setAttribute('aria-keyshortcuts',COLORS[k].key);b.setAttribute('aria-label','Add '+COLORS[k].name);
  b.textContent=COLORS[k].key+' · '+COLORS[k].name;b.title=COLORS[k].name+' ('+COLORS[k].key+')';
  let touchAdded=-Infinity;
  const add=()=>{if(can()&&!b.disabled)void invoke('add',{element:k});};
  b.addEventListener('pointerdown',e=>{
   // A second finger doesn't always generate a click while the first finger
   // owns the held Attack pointer. Add once from the second finger itself.
   if(e.pointerType!=='touch')return;
   e.preventDefault();touchAdded=e.timeStamp;add();
  });
  b.onclick=e=>{if(e.pointerType==='touch'||(e.detail>0&&e.timeStamp-touchAdded<600))return;add();};
  choices.append(b);
 }
 function finishPress(pointer,forced=false){
  if(!press||press.pointer!==pointer)return;
  const token=press;press=null;
  // A tap can end before a hosted server acknowledges the start; keep the two
  // operations ordered and do not release a rejected start.
  void token.started.then(ok=>{if(ok!==false)return forced?interrupt():stop();}).catch(()=>{});
 }
 attack.addEventListener('pointerdown',e=>{
  if(e.button!==0||!can()||attack.disabled)return;
  pointerClick=true;
  const v=read();
  if(v?.focus==='grimoire'&&!v.readiedSpell){void Promise.resolve(start()).catch(()=>{});return;}
  if(press)return;
  const pointer=e.pointerId;
  press={pointer,started:Promise.resolve(start())};
  try{attack.setPointerCapture(pointer);}catch{}
 });
 attack.addEventListener('pointerup',e=>finishPress(e.pointerId));
 attack.addEventListener('pointercancel',e=>finishPress(e.pointerId,true));
 attack.addEventListener('lostpointercapture',e=>finishPress(e.pointerId,true));
 win.addEventListener('blur',()=>{pointerClick=false;if(press)finishPress(press.pointer,true);});
 // Keyboard activations (and gamepad-generated clicks) are a tap unless the
 // normal Attack binding or touch pointer owns a held press.
 attack.onclick=e=>{
  if(e.detail>0||pointerClick){pointerClick=false;return;}
  if(!can()||attack.disabled)return;
  const v=read(),book=v?.focus==='grimoire'&&!v.readiedSpell;
  void Promise.resolve(start()).then(ok=>{if(ok!==false&&!book)return stop();}).catch(()=>{});
 };
 // Some touch browsers omit the synthetic click when capture is cancelled.
 attack.addEventListener('contextmenu',e=>{e.preventDefault();pointerClick=false;});
 cancel.onclick=()=>{if(can()){press=null;void interrupt();}};
 root.addEventListener('contextmenu',e=>{
  if(read()?.channel&&can()){
   e.preventDefault();e.stopPropagation();void invoke('defend');
  }
 });
 readied.addEventListener('click',e=>{
  const button=e.target.closest('[data-elemental-slot]');
  if(button&&!button.disabled&&can())void invoke('focus',{slot:button.dataset.elementalSlot});
 });
 function select(id,book){
  if(!book||!can()||id===book.selectedId&&read()?.mode)return Promise.resolve(false);
  const pending=Promise.resolve(invoke('selectSpell',{book:book.id,id}));
  pendingSelection=pending;
  void pending.finally(()=>{if(pendingSelection===pending)pendingSelection=null;}).catch(()=>{});
  return pending;
 }
 list.addEventListener('click',e=>{
  const opt=e.target.closest('[data-elemental-spell]');
  if(opt&&list.contains(opt))void select(opt.dataset.elementalSpell,selectedBook(read())).catch(()=>{});
 });
 list.addEventListener('keydown',e=>{
  if((e.code==='Space'||e.key===' ')&&keyboard(e)){e.stopPropagation();return;}
  if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key)||e.altKey||e.metaKey||e.ctrlKey)return;
  const opts=[...list.querySelectorAll('[data-elemental-spell]')];
  if(!opts.length)return;
  const index=Math.max(0,opts.indexOf(e.target.closest('[data-elemental-spell]')));
  const next=opts[e.key==='Home'?0:e.key==='End'?opts.length-1:Math.min(opts.length-1,Math.max(0,index+(e.key==='ArrowUp'?-1:1)))];
  e.preventDefault();e.stopPropagation();next.focus({preventScroll:true});next.scrollIntoView({block:'nearest'});next.click();
 });
 function updateBookList(book){
  const rows=book?.spells??[];
  const stamp=JSON.stringify([book?.id,book?.selectedId,rows.map(sp=>[sp.id,sp.name,sp.elements,sp.duration])]);
  if(stamp===pickedKey)return;
  pickedKey=stamp;
  const previous=list.contains(doc.activeElement)?doc.activeElement?.dataset.elementalSpell:null;
  const oldScroll=list.scrollTop;
  list.replaceChildren();
  const frag=doc.createDocumentFragment();
  if(!rows.length){
   const msg=doc.createElement('p');msg.className='elemental-empty';msg.textContent='No written spells. Open this grimoire from Inventory to write one.';frag.append(msg);
  }
  for(const [i,sp] of rows.entries()){
   const isSelected=sp.id===book?.selectedId;
   const b=doc.createElement('button'),name=doc.createElement('span'),meta=doc.createElement('small');
   b.type='button';b.dataset.elementalSpell=sp.id;b.dataset.elementalPadControl='';b.setAttribute('role','option');
   b.setAttribute('aria-selected',String(isSelected));
   b.tabIndex=isSelected||(!book.selectedId&&i===0)?0:-1;
   name.textContent=sp.name;meta.textContent=(sp.elements?.length?sp.elements.map(k=>COLORS[k]?.key??k).join(' → '):'Unshaped')+' · '+sp.duration+' s';
   b.append(name,meta);frag.append(b);
  }
  list.append(frag);list.scrollTop=oldScroll;
  if(previous)[...list.children].find(n=>n.dataset.elementalSpell===previous)?.focus({preventScroll:true});
 }
 function updateFocusList(v){
  const opts=v?.focusOptions??[];
  const stamp=JSON.stringify([v?.focusSlot,opts]);
  if(stamp!==layoutFocusKey){
   layoutFocusKey=stamp;
   readied.replaceChildren();
   for(const row of opts){
    const b=doc.createElement('button');b.type='button';b.dataset.elementalSlot=row.slot;
    b.textContent=row.label;b.setAttribute('aria-pressed',String(row.slot===v.focusSlot));b.disabled=row.enabled===false;
    readied.append(b);
   }
  }
  hide(readied,opts.length<2);
 }
 function updateGolems(v){
  const rows=Array.isArray(v?.golems)?v.golems:[];
  hide(golems,!rows.length);
  if(!rows.length)return;
  write(golems.querySelector('summary'),'Elemental golems ('+rows.length+')');
  const enemy=selectedTarget?.(),target=typeof enemy==='string'&&enemy?enemy:null;
  const stamp=JSON.stringify([rows.map(g=>[g.id,g.name,g.order]),target]);
  if(stamp===golemListKey)return;
  golemListKey=stamp;
  const focus=golemList.contains(doc.activeElement)?[doc.activeElement.dataset.golemId,doc.activeElement.dataset.golemOrder]:null;
  const scroll=golemList.scrollTop;
  golemList.replaceChildren();
  for(const g of rows){
   const article=doc.createElement('article'),name=doc.createElement('strong'),actions=doc.createElement('div');
   name.textContent=g.name;actions.className='elemental-golem-actions';article.append(name,actions);
   for(const order of ['follow','hold','guard',...(target?['attack']:[]),'dismiss']){
    const button=doc.createElement('button');button.type='button';button.textContent=order[0].toUpperCase()+order.slice(1);
    button.dataset.golemId=g.id;button.dataset.golemOrder=order;
    button.setAttribute('aria-label',button.textContent+' · '+g.name);
    if(order!=='dismiss')button.setAttribute('aria-pressed',String(g.order===order));
    button.onclick=()=>{if(can())void dispatch({action:'elementalGolem',id:g.id,command:order,...(order==='attack'?{targetId:target}:{})});};
    actions.append(button);
    if(focus?.[0]===g.id&&focus[1]===order)win.queueMicrotask(()=>button.isConnected&&button.focus({preventScroll:true}));
   }
   golemList.append(article);
  }
  golemList.scrollTop=scroll;
 }
 function sync(){
  const v=read();
  const casting=!!v&&(!!v.mode||!!v.channel||v.focus==='grimoire');
  const show=casting||!!v?.golems?.length;
  const visibilityChanged=root.hidden===show;
  hide(root,!show);if(visibilityChanged)syncLayout?.();
  if(!show){if(editor?.root.isConnected)refreshEditor();return;}
  hide(castingPane,!casting);updateGolems(v);
  if(!casting){write(title,'Elemental golems');if(editor?.root.isConnected)refreshEditor();return;}
  updateFocusList(v);
  const earlierFocus=root.contains(doc.activeElement)?doc.activeElement:null;
  const legacy=Boolean(v.mode&&v.readiedSpell),grimoire=!legacy&&v.focus==='grimoire',book=selectedBook(v),channel=v.channel??null,manual=v.mode&&!legacy&&!grimoire&&!!v.focus,slots=channel?.elements??[];
  const limit=Math.max(0,finite(v.capacity,grimoire?3:v.focus==='hands'?1:2));
  const cooling=finite(v.cooldown)>0;
  write(title,legacy?'Magic casting: '+v.readiedSpell:grimoire?'Grimoire · '+(book?.name??'Written spells'):'Elemental casting · '+(v.focusLabel??(v.focus==='hands'?'Bare hands':v.focus==='wand'?'Wand':v.focus==='staff'?'Staff':'No free focus')));
  hide(selection,!grimoire);if(grimoire)updateBookList(book);
  hide(choices,!manual);
  if(manual)for(const b of choices.children){
   const k=b.dataset.elementalAdd;
   const known=v.known?.includes(k)??false;
   hide(b,!known);
   b.disabled=!channel||slots.length>=limit||channel.focus==='grimoire';
  }
  attack.disabled=!v.mode||!legacy&&(!v.focus||cooling||(grimoire&&(!book?.selectedId||!!v.queued))||(!grimoire&&!!channel&&!press));
  write(attack,legacy?'Cast '+v.readiedSpell:grimoire?(v.queued?'Next cast queued':channel?'Queue selected spell':'Cast selected spell'):press?'Release to cast':'Hold to channel');
  hide(cancel,!channel&&!v.queued);
  // Switching from held Attack to element selection must not eject controller
  // focus. The selected cantrip also becomes disabled when capacity is reached.
  if(earlierFocus&&(earlierFocus.disabled||earlierFocus.hidden)){
   const next=manual?choices.querySelector('button:not([disabled],[hidden])'):null;
   (next??(!cancel.hidden?cancel:!attack.disabled?attack:fold)).focus({preventScroll:true});
  }
  write(cap,legacy?'Clear the readied spell in your Spellbook to channel elements.':grimoire?'Written channel · 0–99 s · up to three cantrips':
   !v.focus?'Free your hands or equip a casting focus.':
   limit===1&&v.focus==='wand'?'Two wands held: one cantrip only · 3 s maximum':
   (v.cap==null?'No fixed time limit':finite(v.cap)+' s maximum')+' · '+limit+(limit===1?' cantrip':' cantrips'));
  hide(cooldown,!cooling||legacy);if(cooling&&!legacy)write(cooldown,'This focus is recharging · '+Math.ceil(finite(v.cooldown)*10)/10+' s');
  hide(charge,!channel);
  if(channel){
   const funded=finite(channel.fundedSeconds),target=finite(channel.targetSeconds,finite(channel.duration,finite(v.cap,20)));
   progress.max=Math.max(.01,target);progress.value=Math.min(funded,progress.max);
   const pace=channel.walkPace;
   write(timer,dec(funded)+' s funded'+(typeof pace==='number'?(pace>0?' · Walk '+Math.round(pace*100)+'%':' · Stand still'):''));
   const outcome=resolveElementalOutcome(slots,funded,{focus:channel.focus??v.focus});
   const recipe=slots.length?slots.map(k=>COLORS[k]?.key??k).join(' → '):'Unshaped';
   const message=channel.defensive?(outcome?.kind==='failure'?'Ward needs more mana':outcome?.tier>=4?'Greater ward (all directions)':'Ward (cast direction)'):slots.length>1&&funded<3?'Not ready · composite needs 3 s':outcome?.name??'Gathering light';
   const earthDepth=!channel.defensive&&slots.length===1&&slots[0]==='E'&&funded>=20?(funded>=200?' · Earthquake empowered':funded>=100?' · Ravine empowered · Earthquake at 200 s':' · Ravine at 100 s'):'';
   write(active,(channel.name?channel.name+' · ':'')+recipe+' · '+message+
    (outcome?.kind==='golem'?' · '+(outcome.upgrades??0)+' upgrades':'')+earthDepth);
  }else write(active,grimoire?(v.mode?'':'Select a written spell to ready elemental casting.'):'Hold Attack, then add an element. Release to cast.');
  hide(queue,!v.queued);
  if(v.queued)write(queue,'Queued: '+(v.queued.name??book?.spells?.find(sp=>sp.id===v.queued.id)?.name??'next written spell'));
  const result=typeof v.last==='string'?v.last:(v.last?.message??v.last?.name);
  hide(last,!result);if(result)write(last,result);
  if(editor?.root.isConnected)refreshEditor();
 }
 function keyboard(e){
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.isComposing||!can())return false;
  const v=read();
  if(!root.hidden&&(e.code==='Space'||e.key===' ')&&list.contains(e.target)&&v?.focus==='grimoire'){
   e.preventDefault();
   // The selector is backed by the latest realm state, which can change
   // between HUD paints (especially after selecting the first written spell).
   if(!e.repeat&&(pendingSelection||v.mode&&!v.queued&&selectedBook(v)?.selectedId))void Promise.resolve(start()).catch(()=>{});
   return true;
  }
  const k=ELEMENTS.find(k=>e.code==='Digit'+COLORS[k].key||e.code==='Numpad'+COLORS[k].key);
  if(!k||!v?.channel||v.channel.focus==='grimoire'||
     e.target?.closest?.('input,select,textarea,[contenteditable="true"]'))return false;
  e.preventDefault();
  if(!e.repeat&&v.known?.includes(k)&&(v.channel.elements?.length??0)<(v.capacity??0))void invoke('add',{element:k});
  return true;
 }
 const relevantControls=v=>!!(v&&(v.focus&&(v.mode||v.channel||v.focus==='grimoire')||v.golems?.length));
 function focusCasting(){
  const v=read();if(!relevantControls(v))return false;
  if(compact){
   compact=false;configureFold();
   try{win.localStorage.setItem('nan-elemental-hud-minimized','0');}catch{}
   syncLayout?.();
  }
  sync();
  if(root.hidden)return false;
  let target;
  if(v.focus==='grimoire')target=list.querySelector('[aria-selected="true"]')??list.querySelector('[role="option"]');
  else if(v.channel)target=choices.querySelector('button:not([disabled],[hidden])');
  if(!target&&!castingPane.hidden&&!attack.disabled)target=attack;
  if(!target&&v.golems?.length)target=golems.querySelector('summary');
  (target??fold).focus({preventScroll:true});
  (target??fold).scrollIntoView({block:'nearest',inline:'nearest'});
  return root.contains(doc.activeElement);
 }
 function spellbookMarkup(){
  const v=read();if(!v)return '';
  return '<section class="elemental-spellbook-intro"><h3>Elemental magic</h3><p>Press X to switch between normal attacks and magic casting. Hold Attack to gather mana. Add Earth, Air, Fire or Water while you channel. Release Attack to cast. A grimoire releases its written recipe automatically.</p>'+
   '<p>On keyboard, use 1 Earth, 2 Air, 3 Fire and 4 Water while channeling. Each element reduces walking speed by one third; three plant your feet. Release without adding an element to keep the charged light. Block fades a held light when you are not casting. Block during a cast to prepare a defensive ward instead; release to protect the cast direction. Tier 4–5 wards protect every direction. To write a spell, open the individual grimoire from its Inventory actions.</p>'+
   '<button type="button" data-act="'+modeAction+'" data-enabled="'+String(!v.mode)+'" aria-pressed="'+String(!!v.mode)+'">'+(v.mode?'Use ordinary Attack':'Ready elemental casting')+'</button>'+
   (relevantControls(v)?' <button type="button" data-act="'+focusAction+'">Focus elemental controls</button>':'')+'</section>';
 }
 function sheetAction(act,a){
  if(act===modeAction){void invoke('toggle',{enabled:a.enabled==='true'});return true;}
  if(act===focusAction){
   if(!relevantControls(read()))return true;
   if(requestFocusCasting)requestFocusCasting();
   else{closeEditor?.();win.requestAnimationFrame(focusCasting);}
   return true;
  }
  return false;
 }
 function open(bookId){
  if(!validBookId(bookId)||!findBook(read(),bookId))return false;
  openEditor?.(bookId);return true;
 }
 function draftFor(id){
  if(!drafts.has(id)){
   if(drafts.size>=32)drafts.delete(drafts.keys().next().value);
   drafts.set(id,emptyDraft());
  }
  return drafts.get(id);
 }
 function renderEditor(host,context){
  // This editor owns its DOM; ordinary panel markup must not be treated as still mounted.
  delete host.dataset.rendered;
  const id=typeof context==='string'?context:context?.book??context?.id;
  if(!validBookId(id)||!findBook(read(),id)){
   editor=null;
   host.replaceChildren();const p=doc.createElement('p');p.className='dim';p.textContent='This grimoire is no longer in your inventory.';host.append(p);
   return;
  }
  const existing=host.querySelector('[data-elemental-editor]');
  if(editor?.id===id&&editor.root===existing){refreshEditor();return;}
  const panel=doc.createElement('section');panel.className='elemental-editor';panel.dataset.elementalEditor=id;
  panel.innerHTML='<div class="elemental-writing">'+
   '<fieldset><legend>Known cantrips</legend><div class="elemental-palette"></div><p>Choose a cantrip for the selected slot. You can use the same element more than once.</p></fieldset>'+
   '<fieldset><legend>Ordered recipe</legend><div class="elemental-ordered" role="group" aria-label="Ordered cantrip slots"></div><button type="button" data-elemental-remove-slot>Remove selected cantrip</button><p>Order stays exactly as written.</p></fieldset>'+
   '<fieldset><legend>Channel</legend><label>Duration <input data-elemental-duration type="text" maxlength="2" inputmode="numeric" pattern="[0-9]{1,2}" aria-label="Channel duration in seconds" autocomplete="off"> seconds</label><p>0–99 seconds. Composite spells need at least 3 funded seconds.</p></fieldset></div>'+
   '<div class="elemental-write-name"><label>Spell name <input data-elemental-name type="text" maxlength="48" autocomplete="off"></label><button type="button" data-elemental-save>Write spell</button><button type="button" data-elemental-new hidden>Write another spell</button></div>'+
   '<dl class="elemental-preview"><div><dt>Expected effect</dt><dd data-preview-effect></dd></div><div><dt>Estimated mana</dt><dd data-preview-cost></dd></div>'+
   '<div data-preview-body-row hidden><dt>First element / body</dt><dd data-preview-body></dd></div>'+
   '<div data-preview-fallback-row hidden><dt>With current mana</dt><dd data-preview-fallback></dd></div></dl>'+
   '<p data-elemental-order class="elemental-order"></p><p data-elemental-writing-status class="elemental-writing-status" role="status" aria-live="polite"></p>'+
   '<section class="elemental-written"><h3>Written in this grimoire</h3><div class="elemental-written-list" data-panel-scroll="elemental-written"></div></section>';
  host.replaceChildren(panel);
  const q=s=>panel.querySelector(s),draft=draftFor(id);
  editor={id,root:panel,draft,name:q('[data-elemental-name]'),duration:q('[data-elemental-duration]'),palette:q('.elemental-palette'),
   slots:q('.elemental-ordered'),removeSlot:q('[data-elemental-remove-slot]'),save:q('[data-elemental-save]'),newSpell:q('[data-elemental-new]'),
   status:q('[data-elemental-writing-status]'),list:q('.elemental-written-list'),effect:q('[data-preview-effect]'),cost:q('[data-preview-cost]'),
   body:q('[data-preview-body]'),bodyRow:q('[data-preview-body-row]'),fallback:q('[data-preview-fallback]'),fallbackRow:q('[data-preview-fallback-row]'),
   order:q('[data-elemental-order]'),listStamp:'',pending:false};
  editor.name.value=draft.name;editor.duration.value=draft.duration;
  for(const k of ELEMENTS){
   const b=doc.createElement('button');b.type='button';b.dataset.elementalKnown=k;b.style.setProperty('--elemental-accent',COLORS[k].color);
   const name=doc.createElement('strong'),domain=doc.createElement('small');name.textContent=k+' · '+COLORS[k].name;domain.textContent=COLORS[k].domain;
   b.append(name,domain);editor.palette.append(b);
  }
  for(let i=0;i<3;i++){
   const b=doc.createElement('button');b.type='button';b.dataset.elementalOrder=String(i);
   b.setAttribute('aria-label','Cantrip slot '+(i+1));editor.slots.append(b);
  }
  panel.addEventListener('click',editorClick);
  editor.name.addEventListener('input',()=>{draft.name=editor.name.value.slice(0,48);});
  editor.duration.addEventListener('input',()=>{
   draft.duration=editor.duration.value.trim().replace(/[^0-9]/g,'').slice(0,2);editor.duration.value=draft.duration;refreshEditor();
  });
  editor.duration.addEventListener('blur',()=>{
   if(!draft.duration)return;
   draft.duration=draft.duration.padStart(2,'0');editor.duration.value=draft.duration;refreshEditor();
  });
  refreshEditor();
 }
 function replaceDraft(row){
  const e=editor;
  Object.assign(e.draft,row?{id:row.id,name:row.name,elements:[...row.elements],duration:String(row.duration).padStart(2,'0'),slot:0}:emptyDraft());
  e.name.value=e.draft.name;e.duration.value=e.draft.duration;write(e.status,'');refreshEditor();
 }
 function editorClick(event){
  const e=editor,b=event.target.closest('button');
  if(!e||!b||!e.root.contains(b)||b.disabled||e.pending)return;
  const draft=e.draft;
  if(b.dataset.elementalKnown){
   const at=Math.min(draft.slot,draft.elements.length,2);
   draft.elements[at]=b.dataset.elementalKnown;
   draft.slot=Math.min(2,at+1);
  }else if(b.dataset.elementalOrder!=null){draft.slot=Math.min(draft.elements.length,Number(b.dataset.elementalOrder));}
  else if(b.hasAttribute('data-elemental-remove-slot')){
   if(draft.slot<draft.elements.length)draft.elements.splice(draft.slot,1);
   draft.slot=Math.min(2,Math.max(0,Math.min(draft.slot,draft.elements.length)));
  }else if(b.hasAttribute('data-elemental-new')){replaceDraft(null);e.name.focus();return;}
  else if(b.dataset.elementalEdit){
   const row=findBook(read(),e.id)?.spells?.find(sp=>sp.id===b.dataset.elementalEdit);
   if(row){replaceDraft(row);e.name.focus();}return;
  }else if(b.dataset.elementalErase){
   void saveEditor(e,'removeSpell',{id:b.dataset.elementalErase});return;
  }else if(b.hasAttribute('data-elemental-save')){
   if(!/^[0-9]{1,2}$/.test(draft.duration))return;
   const preview=elementalWritingPreview(draft.elements,Number(draft.duration),read());
   const name=draft.name.trim()||preview.result?.name||'Unshaped mana';
   void saveEditor(e,'saveSpell',{...(draft.id?{id:draft.id}:{}),name,elements:[...draft.elements],duration:Number(draft.duration)});
   return;
  }
  refreshEditor();
 }
 async function saveEditor(e,op,fields){
  e.pending=true;write(e.status,'');refreshEditor();
  try{
   const ok=await invoke(op,{book:e.id,...fields});
   if(editor!==e)return;
   if(ok!==false){
    if(op==='saveSpell'||fields.id===e.draft.id)replaceDraft(null);
    write(e.status,op==='saveSpell'?'Saved to this grimoire.':'Removed from this grimoire.');
   }else write(e.status,'That change could not be saved. Your draft is still here.');
  }catch{if(editor===e)write(e.status,'Could not reach the realm. Your draft is still here.');}
  finally{e.pending=false;if(editor===e)refreshEditor();}
 }
 function refreshEditor(){
  const e=editor;if(!e)return;
  const v=read(),book=findBook(v,e.id),draft=e.draft;
  if(!book){
   write(e.status,'This grimoire is no longer in your inventory.');
   for(const node of e.root.querySelectorAll('button,input'))node.disabled=true;
   return;
  }
  for(const node of [e.name,e.duration])node.disabled=e.pending;
  for(const btn of e.palette.children)btn.disabled=e.pending||!v.known?.includes(btn.dataset.elementalKnown);
  for(const btn of e.slots.children){
   const i=Number(btn.dataset.elementalOrder),k=draft.elements[i];
   write(btn,(i+1)+'. '+(k?COLORS[k].name:'Empty'));
   btn.disabled=e.pending||i>draft.elements.length;btn.setAttribute('aria-pressed',String(i===draft.slot));
   btn.style.setProperty('--elemental-accent',k?COLORS[k].color:'#a5c1be');
  }
  e.removeSlot.disabled=e.pending||!draft.elements[draft.slot];
  e.save.disabled=e.pending||!draft.duration||(!draft.id&&book.spells?.length>=(v.spellLimit??spellCountLimit));
  hide(e.newSpell,!draft.id);e.newSpell.disabled=e.pending;
  write(e.save,draft.id?'Save written spell':'Write spell');
  const preview=elementalWritingPreview(draft.elements,Number(draft.duration),v);
  const details=preview.result?.effect?.description??preview.result?.effect?.summary;
  write(e.effect,preview.label+(details?' · '+details:''));
  write(e.cost,costText(preview.cost)+' MP · '+costText(v.mana)+' MP available');
  hide(e.bodyRow,!preview.first);if(preview.first)write(e.body,preview.first+(preview.eligible?(preview.intended>=20?' · '+(preview.result?.name??'Golem'):' · potential golem'):''));
  hide(e.fallbackRow,!preview.short);
  if(preview.short)write(e.fallback,preview.lowerLabel+' ('+dec(preview.supported)+' s funded)'+
   (preview.lower?.kind==='golem'?' · '+preview.lower.upgrades+' upgrades':''));
  write(e.order,preview.warning??(preview.result?.kind==='golem'?(preview.result.upgrades??0)+' upgrades at the written duration.':''));
  const existing=book.spells??[],hash=JSON.stringify([e.pending,existing.map(sp=>[sp.id,sp.name,sp.elements,sp.duration])]);
  if(e.listStamp===hash)return;
  e.listStamp=hash;
  const oldScroll=e.list.scrollTop;
  const using=doc.activeElement?.dataset?.elementalEdit??null;
  e.list.replaceChildren();
  if(!existing.length){const msg=doc.createElement('p');msg.textContent='Nothing is written in this grimoire yet.';e.list.append(msg);}
  for(const sp of existing){
   const row=doc.createElement('div'),info=doc.createElement('span'),label=doc.createElement('strong'),meta=doc.createElement('small'),
    edit=doc.createElement('button'),remove=doc.createElement('button');
   row.className='elemental-written-row';label.textContent=sp.name;
   meta.textContent=(sp.elements.length?sp.elements.join(' → '):'Unshaped')+' · '+sp.duration+' s';
   info.append(label,meta);edit.type=remove.type='button';edit.textContent='Edit';remove.textContent='Remove';
   edit.dataset.elementalEdit=sp.id;remove.dataset.elementalErase=sp.id;edit.disabled=remove.disabled=e.pending;
   edit.setAttribute('aria-label','Edit '+sp.name);remove.setAttribute('aria-label','Remove '+sp.name);
   row.append(info,edit,remove);e.list.append(row);
   if(using===sp.id)edit.focus({preventScroll:true});
  }
  e.list.scrollTop=oldScroll;
 }
 return {elementalRoot:root,sync,keydown:keyboard,focusCasting,open,renderEditor,spellbookMarkup,handleSheetAction:sheetAction,
  closeEditor:()=>closeEditor?.()};
}