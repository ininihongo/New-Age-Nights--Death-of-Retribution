import {subclassIcon} from './subclass-spellbook.mjs';
const entities={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const esc=(value='')=>String(value).replace(/[&<>"']/g,x=>entities[x]);
const categories={
 reinforced:{name:'Reinforced Skills',path:'M12 2l2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8zM4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3'},
 procedural:{name:'Procedural mastery',path:'M12 2 22 8v8l-10 6-10-6V8zM12 7v10M7 12h10'},
 signature:{name:'Signature abilities',path:'m12 3 8 4v7l-8 7-8-7V7zm0 5 3 4-3 4-3-4z'},
 weapon:{name:'Weapon',path:'M3 21l6-6m-4-3 7 7m-3-7 10-10 3 0 0 3-10 10'},
 classic:{name:'Core abilities',path:'M12 3v18M3 12h18M6 6l12 12M6 18 18 6'}
};
const fromCategory=value=>{
 const key=String(value??'').toLowerCase();
 return key.includes('reinforced')?'reinforced':key.includes('signature')?'signature':key.includes('classic')||key.includes('core')?'classic':'other';
};
const skillCategory=move=>move?.id?.startsWith('ps:')?'procedural':move?.id?.startsWith('subclass:')?'subclass':move?.id?.startsWith('weapon:')?'weapon':move?.id?.startsWith('reinforced-')?'reinforced':move?.id?.startsWith('classic-')?'classic':fromCategory(move?.category);
const svg=(category,key)=>{
 const c=categories[category];
 return c?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="'+c.path+'"/></svg>':
  '<span class="skill-placeholder" aria-hidden="true">'+esc(key??'·')+'</span>';
};
export const skillKeyLabel=i=>String((i+1)%10);
export function shiftSkillSlot(e){
 if(!e?.shiftKey||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.synthetic||!/^Digit[0-9]$/.test(e.code??''))return null;
 return (Number(e.code.at(-1))+9)%10;
}
export function renderSkillCollection(moves=[]){
 const groups=new Map();
 for(const move of moves){
  const category=skillCategory(move),base=category==='subclass'||category==='procedural'?(move.category??categories[category]?.name??'Subclass skills'):(categories[category]?.name??'Other skills'),
   label=category==='reinforced'&&move.category&&fromCategory(move.category)==='other'?base+' · '+move.category:base;
  const list=groups.get(label)??[];
  list.push({...move,category});groups.set(label,list);
 }
 const rank=label=>label.startsWith(categories.reinforced.name)?1:label===categories.signature.name?2:label===categories.classic.name?3:4;
 const sections=[...groups].sort(([a],[b])=>rank(a)-rank(b)||a.localeCompare(b)).map(([label,list])=>{
  const cards=list.sort((a,b)=>String(a.name).localeCompare(String(b.name))).map(m=>
   '<li class="skill-collection-card" data-skill-category="'+esc(m.category)+'"><button type="button" class="skill-source" data-skill-source="'+esc(m.id)+
   '" aria-label="Choose '+esc(m.name)+' for assignment" aria-pressed="false" draggable="false"'+(m.unavailable?' disabled aria-disabled="true"':'')+'>'+ (m.category==='subclass'?subclassIcon(m.letters,m.name?.slice(0,1)):svg(m.category,m.name?.slice(0,1)))+'</button><div><strong>'+esc(m.name)+'</strong><p>'+
   esc(m.description)+(m.unavailable?' <span class="subclass-unsupported">Learned · activation not implemented for this combination.</span>':'')+(Number(m.cooldown)>0?' <span class="skill-cooldown">Cooldown: '+esc(m.cooldown)+'s</span>':'')+'</p></div></li>');
  return '<details data-memory-key="skills-'+esc(label)+'" open><summary>'+esc(label)+' <small>'+list.length+'</small></summary><ul>'+cards.join('')+'</ul></details>';
 }).join('');
 return '<section class="skill-collection" data-panel-scroll="skills" aria-label="Unlocked skills"><p>Drag a skill icon onto any open hotbar. You can also select a skill, then select a slot. Only the checked hotbar responds to <kbd>Shift</kbd> + <kbd>1–0</kbd>.</p>'+
  '<div class="skill-assignment-tools"><button type="button" data-skill-clear aria-pressed="false">Clear a slot</button>'+
  '<span data-skill-prompt role="status">Select a skill or drag one onto a slot.</span></div>'+
  (sections||'<p class="skill-empty">No active skills unlocked. Raise an attribute to rank 4 for a core ability, or master a skill hex or learn a signature, subclass or Reinforced Skill in SPECIAL.</p>')+'</section>';
}
const focusSelector='[data-skill-open],[data-skill-add],[data-skill-select],[data-skill-slot],[data-skill-minimize],[data-skill-close],[data-skill-reopen]';
const foldedKey='nan-skill-hotbar-folded-v1';
export function installSkillHotbars({root,viewport,avoidPanel,collection,player,gameTime,skills,items=()=>[],layout,limit=6,registerPanel,syncLayout,mayEdit,mayUse,mayUseItem=mayUse,inCollection,openCollection,dispatch}){
 const doc=root.ownerDocument,win=doc.defaultView;
 const deck=doc.createElement('div');deck.className='skill-hotbar-deck';deck.hidden=true;viewport.append(deck);
 const primary=doc.createElement('section');primary.className='skill-hotbar';primary.dataset.skillRow='0';
 primary.setAttribute('aria-label','Skill hotbar 1');root.append(primary);
 const rows=[primary];
 let folded=new Set();
 try{
  const saved=JSON.parse(win.localStorage.getItem(foldedKey));
  if(Array.isArray(saved))folded=new Set(saved.filter(i=>Number.isInteger(i)&&i>0&&i<limit));
 }catch{}
 function setFold(n,value){
  if(value)folded.add(n);else folded.delete(n);
  try{win.localStorage.setItem(foldedKey,JSON.stringify([...folded]));}catch{}
 }
 let geometryFrame=0;
 function scheduleGeometry(){
  if(!geometryFrame)geometryFrame=win.requestAnimationFrame(reportHeight);
 }
 function reportHeight(){
  geometryFrame=0;
  const css=doc.body.style,h=root.offsetHeight+'px';
  if(css.getPropertyValue('--skill-hotbar-height')!==h)css.setProperty('--skill-hotbar-height',h);
  // Measure the actual controls instead of guessing a phone/fullscreen dock
  // offset. The extra bars must never obscure the default hands readout.
  const v=viewport.getBoundingClientRect(),scale=v.height/viewport.clientHeight||1;
  const lowest=root.hidden?0:Math.ceil((v.bottom-Math.min(root.parentElement.getBoundingClientRect().top,
   avoidPanel&&!avoidPanel.hidden&&!avoidPanel.hasAttribute('data-layout-custom')?avoidPanel.getBoundingClientRect().top:v.bottom))/scale);
  const compactColumns=!root.hidden&&viewport.clientWidth>=620&&viewport.clientHeight<460;
  const heights=[0,0];
  for(const el of rows.slice(1)){
   if(!el||el.hidden||deck.hidden||el.hasAttribute('data-layout-custom'))continue;
   const col=compactColumns&&heights[1]<heights[0]?1:0;
   const style=(heights[col]+6)+'px';
   if(el.style.getPropertyValue('--skill-offset')!==style)el.style.setProperty('--skill-offset',style);
   const column=compactColumns?String(col):'';
   if(el.dataset.skillColumn!==column)el.dataset.skillColumn=column;
   heights[col]+=el.offsetHeight+6;
  }
  const anchor=lowest+'px',reserved=(lowest+Math.max(...heights)+7)+'px';
  if(deck.style.getPropertyValue('--skill-deck-anchor')!==anchor)deck.style.setProperty('--skill-deck-anchor',anchor);
  if(css.getPropertyValue('--skill-deck-ground')!==reserved)css.setProperty('--skill-deck-ground',reserved);
  syncLayout?.();
 }
 const sizes=win.ResizeObserver?new win.ResizeObserver(scheduleGeometry):null;
 sizes?.observe(root);sizes?.observe(viewport);sizes?.observe(root.parentElement);
 const positions=new win.MutationObserver(scheduleGeometry);
 if(avoidPanel){
  sizes?.observe(avoidPanel);
  positions.observe(avoidPanel,{attributes:true,attributeFilter:['hidden','data-layout-custom']});
 }
 function rowAt(b){
  if(rows[b])return rows[b];
  const el=doc.createElement('section');el.id='skillHotbar'+(b+1);el.className='skill-hotbar skill-hotbar-window';
  el.dataset.skillRow=String(b);el.hidden=true;el.setAttribute('aria-label','Skill hotbar '+(b+1));deck.append(el);
  rows[b]=el;sizes?.observe(el);positions.observe(el,{attributes:true,attributeFilter:['data-layout-custom']});
  registerPanel?.(el,'skillHotbar'+(b+1));return el;
 }
 const owns=el=>root.contains(el)||deck.contains(el);
 const elements=selector=>[...root.querySelectorAll(selector),...deck.querySelectorAll(selector)];
 let selected=null,clear=false,drag=null,dragGhost=null,hover=null,suppressed=null,busy=null,signature=null,repaint=false;
 const selection=()=>selected&&skills(player(),gameTime()).find(q=>q.id===selected);
 function refreshChoice(){
  const picked=inCollection()?selection():null;
  if(!picked)selected=null;
  if(!inCollection())clear=false;
  for(const el of collection.querySelectorAll('[data-skill-source]')){
   const value=String(picked?.id===el.dataset.skillSource);
   if(el.getAttribute('aria-pressed')!==value)el.setAttribute('aria-pressed',value);
  }
  const text=clear?'Select the slot you want to clear.':picked?'Select a slot for '+picked.name+'.':'Select a skill or drag one onto a slot.';
  const status=collection.querySelector('[data-skill-prompt]'),clearButton=collection.querySelector('[data-skill-clear]');
  if(status&&status.textContent!==text)status.textContent=text;
  if(clearButton&&clearButton.getAttribute('aria-pressed')!==String(clear))clearButton.setAttribute('aria-pressed',String(clear));
  const editing=!!picked||clear||!!drag?.moved;
  root.toggleAttribute('data-skill-editing',editing);deck.toggleAttribute('data-skill-editing',editing);
 }
 const actual=()=>layout(player());
 function restoreFocus(el){
  if(!el?.matches?.(focusSelector)||!owns(el))return ()=>{};
  const keys=Object.keys(el.dataset).filter(k=>k.startsWith('skill'));
  return ()=>elements(focusSelector).find(b=>!b.closest('[hidden]')&&keys.every(k=>el.dataset[k]===b.dataset[k]))?.focus({preventScroll:true});
 }
 function update(){
  const p=player(),v=p?actual():null,on=!!v;
  if(root.hidden===on){root.hidden=deck.hidden=!on;scheduleGeometry();}
  if(!on){
   if(drag)cancelDrag();selected=null;clear=false;return;
  }
  const {active,bars,closed=[]}=v;
  const moves=[...skills(p,gameTime()),...items(p,gameTime(),bars)],known=new Map(moves.map(q=>[q.id,q]));
  const key=JSON.stringify([active,bars,closed,[...folded],moves.filter(q=>bars.some(row=>row.includes(q.id))).map(q=>[q.id,q.name,q.category,q.letters,q.unavailable])]);
  if(key!==signature){
   if(drag?.moved)repaint=true;
   else{
    signature=key;repaint=false;
    const focus=restoreFocus(doc.activeElement);
    const activeMark=b=>active===b;
    for(let b=0;b<bars.length;b++){
     const row=bars[b],el=rowAt(b),enabled=activeMark(b),number=b+1,minimized=b>0&&folded.has(b);
     el.hidden=closed.includes(b);
     el.dataset.skillActive=String(enabled);
     el.toggleAttribute('data-hud-minimized',minimized);
     if(el.hidden){el.replaceChildren();continue;}
     const showControls=!minimized||b===0;
     const slots=showControls?Array.from({length:10},(_,i)=>{
      const q=known.get(row[i]),label=skillKeyLabel(i),category=skillCategory(q);
      const name='Hotbar '+number+', slot '+label+': '+(q?.name??'Empty')+(q?.unavailable?' · activation unavailable':'');
      return '<button type="button" class="skill-hotbar-slot" data-skill-slot="'+i+'" data-skill-bar="'+b+'" data-skill-category="'+category+
       '" data-skill-id="'+esc(row[i]??'')+'" data-skill-filled="'+!!q+'" aria-label="'+esc(name)+'"'+(enabled?' aria-keyshortcuts="Shift+'+label+'"':'')+
       ' title="'+esc(name+(enabled?' · Shift + '+label:' · Make this bar active to use')+(q?.description?' · '+q.description:''))+'">'+
       (q?(category==='subclass'?subclassIcon(q.letters,q.name?.slice(0,1)):svg(category,q.name?.slice(0,1))):'<span class="skill-placeholder" aria-hidden="true">·</span>')+
       '<kbd aria-hidden="true">'+label+'</kbd><span class="skill-timer" aria-hidden="true"></span></button>';
     }).join(''):'';
     const buttons=b===0?
      '<button type="button" data-skill-open title="Open the Skills menu">Skills</button><small>Shift + 1-0 · checked bar</small>':
      '<span class="skill-window-actions"><button type="button" data-skill-minimize="'+b+'" aria-expanded="'+!minimized+'" aria-label="'+
       (minimized?'Restore':'Minimize')+' hotbar '+number+'" title="'+(minimized?'Restore':'Minimize')+' hotbar '+number+'">'+
       (minimized?svg('reinforced'):'−')+'</button><button type="button" data-skill-close="'+b+'" aria-label="Close hotbar '+number+
       '" title="Close hotbar '+number+' (keeps its skills)">×</button></span>';
     const add=showControls?'<button type="button" data-skill-add="'+b+'" aria-label="Add a hotbar from bar '+number+'" title="'+
      (bars.length<limit?'Add a hotbar':'Maximum '+limit+' hotbars; reopen a closed bar below')+'"'+(bars.length>=limit?' disabled':'')+'>+</button>':'';
     const reopen=b===0&&closed.length?'<div class="skill-hotbar-reopen" aria-label="Closed skill hotbars"><span>Reopen:</span>'+closed.map(i=>
      '<button type="button" data-skill-reopen="'+i+'" aria-label="Reopen hotbar '+(i+1)+'" title="Reopen hotbar '+(i+1)+'">'+(i+1)+'</button>').join('')+'</div>':'';
     el.innerHTML='<div class="skill-hotbar-controls"><label title="Make this the active hotbar"><input type="radio" name="skill-hotbar-active" data-skill-select="'+b+
      '" aria-label="Make hotbar '+number+' active"'+(enabled?' checked':'')+'> <span>Bar '+number+'</span></label>'+add+buttons+'</div>'+
      (showControls?'<div class="skill-hotbar-slots">'+slots+'</div>':'')+reopen;
    }
    for(let b=bars.length;b<rows.length;b++)rows[b].hidden=true;
    focus();scheduleGeometry();
   }
  }
  for(const el of elements('[data-skill-slot]')){
   if(el.closest('[hidden]'))continue;
   const {skillBar,skillSlot}=el.dataset,q=known.get(bars[Number(skillBar)]?.[Number(skillSlot)]);
   const clock=el.querySelector('.skill-timer'),seconds=Math.ceil(Number(q?.remaining)||0),value=seconds>0?String(seconds):'';
   if(clock.textContent!==value)clock.textContent=value;
   el.toggleAttribute('data-skill-cooling',seconds>0);
  }
  refreshChoice();
 }
 async function send(op,fields={}){
  if(!mayEdit()||busy)return false;
  const token=busy={};
  try{return !!(await dispatch({action:'skillHotbar',op,...fields}));}
  finally{if(busy===token){busy=null;update();}}
 }
 function useSlot(slot,expectedBar=null){
  const state=actual();
  if(!state||!Number.isInteger(slot)||slot<0||slot>9||
    expectedBar!==null&&Number(expectedBar)!==state.active||!state.bars[state.active]?.[slot])return false;
  const id=state.bars[state.active][slot],weapon=id.startsWith('weapon:');
  if(!(weapon?mayUseItem():mayUse()))return false;
  const entry=(weapon?items(player(),gameTime(),state.bars):skills(player(),gameTime())).find(q=>q.id===id);
  if(!entry)return false;
  if(entry.unavailable||Number(entry.remaining)>0)return true;
  void send('use',{bar:state.active,slot});return true;
 }
 const slotAt=(x,y)=>{
  const el=doc.elementFromPoint(x,y)?.closest('[data-skill-slot]');
  return el&&owns(el)&&!el.closest('[hidden]')?el:null;
 };
 function markHover(el){
  if(hover===el)return;
  hover?.removeAttribute('data-skill-hover');hover=el;
  hover?.setAttribute('data-skill-hover','');
 }
 function markDrag(ev){
  if(ev.pointerId!==drag?.pointer||!inCollection()||!mayEdit()){if(drag&&ev.pointerId===drag.pointer)cancelDrag();return;}
  if(!drag.moved&&Math.hypot(ev.clientX-drag.x,ev.clientY-drag.y)<(ev.pointerType==='touch'?10:6))return;
  if(!drag.moved){
   drag.moved=true;
   dragGhost=doc.createElement('span');dragGhost.className='skill-drag-ghost';dragGhost.setAttribute('aria-hidden','true');
   const item=skills(player(),gameTime()).find(q=>q.id===drag.id);
   dragGhost.innerHTML=skillCategory(item)==='subclass'?subclassIcon(item?.letters,item?.name?.slice(0,1)):svg(skillCategory(item),item?.name?.slice(0,1));doc.body.append(dragGhost);refreshChoice();
  }
  ev.preventDefault();dragGhost.style.left=ev.clientX+'px';dragGhost.style.top=ev.clientY+'px';
  markHover(slotAt(ev.clientX,ev.clientY));
 }
 function cancelDrag(){
  const d=drag;drag=null;
  if(d?.source.hasPointerCapture?.(d.pointer))d.source.releasePointerCapture(d.pointer);
  dragGhost?.remove();dragGhost=null;markHover(null);refreshChoice();
 }
 function finishDrag(ev){
  if(ev.pointerId!==drag?.pointer)return;
  const d=drag,slot=d.moved&&mayEdit()&&inCollection()&&slotAt(ev.clientX,ev.clientY);
  cancelDrag();
  if(!d.moved)return;
  suppressed={until:win.performance.now()+500,targets:[d.source,slot]};
  ev.preventDefault();
  if(slot){
   const {skillBar,skillSlot}=slot.dataset;
   selected=null;clear=false;refreshChoice();
   void send('assign',{bar:Number(skillBar),slot:Number(skillSlot),id:d.id});
  }else if(repaint)update();
 }
 collection.addEventListener('pointerdown',e=>{
  const source=e.target.closest('[data-skill-source]:not([disabled])');
  if(!source||!inCollection()||!mayEdit()||busy||drag||e.button!==0||e.isPrimary===false)return;
  drag={source,pointer:e.pointerId,id:source.dataset.skillSource,x:e.clientX,y:e.clientY,moved:false};
  try{source.setPointerCapture(e.pointerId);}catch{}
 });
 // Some mobile browsers still resolve native scrolling after a captured pointer starts.
 // Suppress scrolling only for touches that began on a draggable skill; taps still click.
 collection.addEventListener('touchmove',e=>{if(drag&&e.touches.length===1&&e.cancelable)e.preventDefault();},{capture:true,passive:false});
 doc.addEventListener('pointermove',markDrag,{passive:false});
 doc.addEventListener('pointerup',finishDrag,{passive:false});
 doc.addEventListener('pointercancel',ev=>{if(ev.pointerId===drag?.pointer)cancelDrag();});
 win.addEventListener('blur',cancelDrag);
 for(const container of [root,deck])container.addEventListener('change',e=>{
  const radio=e.target.closest?.('[data-skill-select]');if(!radio||!mayEdit())return;
  const bar=Number(radio.dataset.skillSelect),state=actual();
  if(state.active!==bar){
   for(const b of elements('[data-skill-select]'))b.checked=Number(b.dataset.skillSelect)===state.active;
   void send('select',{bar});
  }
 });
 doc.addEventListener('click',e=>{
  const el=e.target.closest?.(focusSelector+',[data-skill-source],[data-skill-clear]');
  if(!el||!mayEdit())return;
  if(suppressed&&win.performance.now()<suppressed.until&&suppressed.targets.includes(el)){
   suppressed=null;e.preventDefault();e.stopImmediatePropagation();return;
  }
  if(el.hasAttribute('data-skill-open')&&(root.contains(el)||collection.contains(el))){e.preventDefault();openCollection();return;}
  if(collection.contains(el)&&inCollection()){
   if(el.hasAttribute('data-skill-clear')){clear=!clear;selected=null;refreshChoice();return;}
   if(el.hasAttribute('data-skill-source')&&!el.disabled){
    selected=selected===el.dataset.skillSource?null:el.dataset.skillSource;clear=false;refreshChoice();return;
   }
  }
  if(!owns(el)||el.closest('[hidden]'))return;
  if(el.hasAttribute('data-skill-add')){void send('add',{bar:Number(el.dataset.skillAdd)});return;}
  if(el.hasAttribute('data-skill-minimize')){
   const bar=Number(el.dataset.skillMinimize);
   setFold(bar,!folded.has(bar));update();return;
  }
  if(el.hasAttribute('data-skill-close')){
   const bar=Number(el.dataset.skillClose),focused=doc.activeElement===el;
   void send('close',{bar}).then(ok=>{if(ok&&focused)root.querySelector('[data-skill-reopen="'+bar+'"]')?.focus({preventScroll:true});});
   return;
  }
  if(el.hasAttribute('data-skill-reopen')){
   const bar=Number(el.dataset.skillReopen),focused=doc.activeElement===el;
   void send('reopen',{bar}).then(ok=>{
    if(!ok)return;
    setFold(bar,false);update();
    if(focused)rows[bar]?.querySelector('[data-skill-select]')?.focus({preventScroll:true});
   });
   return;
  }
  const state=actual();
  if(el.hasAttribute('data-skill-select')){
   e.preventDefault();
   const bar=Number(el.dataset.skillSelect);
   if(bar!==state.active)void send('select',{bar});
   return;
  }
  if(el.hasAttribute('data-skill-slot')){
   const bar=Number(el.dataset.skillBar),slot=Number(el.dataset.skillSlot),picked=inCollection()?selection():null;
   if(picked||clear&&inCollection()){
    void send('assign',{bar,slot,id:picked?.id??null});selected=null;clear=false;refreshChoice();
   }else useSlot(slot,bar);
  }
 },true);
 return {update,useSlot,weaponDrop(node,id){
  const slot=node?.closest('[data-skill-slot]');
  if(!slot||!owns(slot)||slot.closest('[hidden]')||!mayEdit())return null;
  return {node:slot,run:()=>send('assign',{bar:Number(slot.dataset.skillBar),slot:Number(slot.dataset.skillSlot),id})};
 }};
}
