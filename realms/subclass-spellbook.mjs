import {proceduralLearned,clearElementText} from './procedural-special.mjs';
import {SUBCLASSES} from './subclass-catalog.mjs';
import {subclassExecutable} from './subclass-runtime.mjs';

const LETTERS=['E','A','F','W'],NAMES={E:'Earth',A:'Air',F:'Fire',W:'Water'};
const esc=value=>String(value??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
export const elementLetters=letters=>LETTERS.filter(k=>letters?.includes(k));
const code=letters=>elementLetters(letters).join('');
export const SUBCLASS_COMBINATIONS=Object.freeze(Array.from({length:15},(_,i)=>LETTERS.filter((_,j)=>(i+1)&(1<<j))).sort((a,b)=>a.length-b.length||a.map(l=>LETTERS.indexOf(l)).join('').localeCompare(b.map(l=>LETTERS.indexOf(l)).join(''))).map(Object.freeze));
export function subclassName(id){return SUBCLASSES.find(c=>c.id===id)?.name??'Subclass';}
export function subclassIcon(letters,center='✦'){
 const on=elementLetters(letters);
 return '<span class="subclass-icon" role="img" aria-label="'+esc(on.map(k=>NAMES[k]).join(', ')||'No elements')+'"><span class="subclass-icon-center">'+esc(center)+'</span>'+LETTERS.map(k=>'<span class="subclass-icon-satellite" data-letter="'+k+'" data-learned="'+on.includes(k)+'" aria-hidden="true">'+k+'</span>').join('')+'</span>';
}
export function subclassGrids(p){
 const learned=proceduralLearned(p).filter(a=>a.kind==='spell');
 return SUBCLASS_COMBINATIONS.map(letters=>({letters,code:code(letters),entries:learned.filter(a=>letters.every(k=>a.letters.includes(k))).sort((a,b)=>a.classId.localeCompare(b.classId)||a.name.localeCompare(b.name))}));
}
const selectedEntry=(slot,choice)=>{
 const i=slot.entries.findIndex(a=>a.id===choice);
 return {current:slot.entries[i<0?0:i]??null,index:i<0?0:i};
};
export function cycleSubclassSlot(p,selection={},letters,step){
 const slot=subclassGrids(p).find(s=>s.code===code(letters));
 if(!slot?.entries.length)return selection;
 const {index}=selectedEntry(slot,selection[slot.code]??(code(p?.subclassReady?.letters)===slot.code?p.subclassReady.id:null));
 const n=slot.entries.length,i=(index+Math.sign(step)+n)%n;
 return {...selection,[slot.code]:slot.entries[i].id};
}
export function subclassBoostDescription(a,letters=a.letters){
 return elementLetters(letters).map(l=>NAMES[l]+': '+clearElementText(a.elements?.[l])).join(' · ');
}
export function subclassReadyView(p){
 const ready=p?.subclassReady;
 const a=ready&&proceduralLearned(p).find(a=>a.id===ready.id&&a.kind==='spell');
 return a&&Array.isArray(ready.letters)&&ready.letters.every(l=>a.letters.includes(l))&&subclassExecutable(a,ready.letters)?{id:a.id,name:a.name,letters:elementLetters(ready.letters)}:null;
}
export function renderSubclassSpellbook(p,selection={}){
 const grids=subclassGrids(p),ready=p?.subclassReady;
 const slotMarkup=slot=>{
  const {current,index}=selectedEntry(slot,selection[slot.code]??(code(ready?.letters)===slot.code?ready.id:null));
  const label=slot.letters.map(k=>NAMES[k]).join(' + '),len=slot.entries.length,selectable=current&&subclassExecutable(current,slot.letters);
  const readied=!!current&&ready?.id===current.id&&code(ready.letters)===slot.code;
  const cycle=(dir,title)=>'<button type="button" class="subclass-cycle" data-act="subclassCycle" data-code="'+slot.code+'" data-dir="'+dir+'" aria-label="'+esc(title+' '+label)+'"'+(len<2?' disabled':'')+'>'+ (dir<0?'‹':'›')+'</button>';
  return '<article class="subclass-spell-slot'+(current?' filled':' empty')+'" aria-label="'+esc(label)+'"><div class="subclass-spell-header">'+cycle(-1,'Previous spell')+subclassIcon(slot.letters,current?.name?.slice(0,1)??'·')+cycle(1,'Next spell')+'</div><small>'+esc(label)+'</small>'+
   (current?'<strong>'+esc(current.name)+'</strong><small>'+esc(subclassName(current.classId))+' · '+(index+1)+'/'+len+'</small><p>'+esc(subclassBoostDescription(current,slot.letters))+'</p>'+
     (selectable?'<button class="subclass-ready" type="button" data-act="subclassReady" data-id="'+esc(current.id)+'" data-code="'+slot.code+'" aria-pressed="'+readied+'">'+(readied?'Readied':'Ready spell')+'</button>':'<p class="subclass-unsupported">Learned · this combination has an unimplemented effect.</p>'):'<span class="subclass-empty-note">Unlearned</span>')+'</article>';
 };
 return '<section class="subclass-spellbook" aria-label="Subclass spell combinations"><div class="subclass-spellbook-intro"><h3>Subclass spells</h3><p>Each element invested unlocks its combination. Cycle overlapping spells with the arrows. Ready a spell and imbue exactly its displayed elements during channeling.</p>'+
 (ready?'<div class="subclass-readied-status"><span>Readied: '+esc(grids.flatMap(s=>s.entries).find(a=>a.id===ready.id)?.name??'Subclass spell')+' · '+esc(code(ready.letters))+'</span><button type="button" data-act="subclassClear">Clear</button></div>':'')+'</div>'+
 [1,2,3,4].map(count=>'<section class="subclass-grid-section"><h4>'+count+' element'+(count===1?'':'s')+'</h4><div class="subclass-spell-grid">'+grids.filter(s=>s.letters.length===count).map(slotMarkup).join('')+'</div></section>').join('')+'</section>';
}
