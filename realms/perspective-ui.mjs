const names={classic:'Classic 2D',orthographic:'Orthographic 3D','first-person':'First person','third-person':'Third person','top-down':'Top-down 3D'};
const arrow={N:'↑',E:'→',S:'↓',W:'←'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export const perspectiveName=id=>id==='perspective-bender'?'Perspective Bender':names[id]??id;
export const perspectiveModes=Object.keys(names);
const perspectiveBaseModes=new Set(['classic','orthographic']);
// The ordinary display setting is the return point, not an unlocked skill.
// Only the learned alternatives make V available. A forced spell or
// training session keeps its current perspective until it ends.
export function nextLearnedPerspective(view,current,ordinary='orthographic',now=view?.now){
 if(!view||view.active||view.temporary&&(!Number.isFinite(now)||!Number.isFinite(view.temporary.until)||view.temporary.until>now))return null;
 const learned=perspectiveModes.filter(id=>!perspectiveBaseModes.has(id)&&view.unlocked?.includes(id));
 if(!learned.length)return null;
 const i=learned.indexOf(current);
 return i<0?learned[0]:learned[i+1]??(ordinary==='classic'?'classic':'orthographic');
}

export function perspectiveOptions(view,current){
 const known=new Set(view?.unlocked??['classic','orthographic']);
 return perspectiveModes.map(id=>'<option value="'+id+'"'+(id===current?' selected':'')+(!known.has(id)?' disabled':'')+'>'+esc(names[id])+(!known.has(id)?' · Train to unlock':'')+'</option>').join('');
}
export function perspectiveConversation(view,target,{button}){
 if(!view||!target)return '';
 const teacher=view.teachers?.find(t=>t.id===target.id),unlocked=new Set(view.unlocked??[]);
 const learn=target.role==null?(teacher?.perspectives??[]).filter(id=>!unlocked.has(id)&&!(id==='perspective-bender'&&view.bender?.unlocked)):[];
 const teach=target.role!=null?[...new Set([...(view.unlocked??[]).filter(id=>!['classic','orthographic'].includes(id)),...(view.bender?.unlocked?['perspective-bender']:[])])]:[];
 const cast=view.bender?.unlocked||view.bender?.rank>0;
 if(!learn.length&&!teach.length&&!cast)return '';
 return '<section class="perspective-conversation"><h3>Ways of seeing</h3>'+
 (learn.length?'<p>Learn a new perspective through a concentration lesson.</p><div class="rpg-actions">'+learn.map(id=>button('Learn '+perspectiveName(id),{act:'perspectiveAction',op:'begin',teacherId:target.id,perspective:id})).join('')+'</div>':'')+
 (teach.length?'<p>Offer this player a lesson in a perspective you know.</p><div class="rpg-actions">'+teach.map(id=>button('Teach '+perspectiveName(id),{act:'perspectiveAction',op:'offer',target:target.id,perspective:id})).join('')+'</div>':'')+
 (cast?'<p>Perspective Bender</p><div class="rpg-actions">'+button('Disorient',{act:'perspectiveAction',op:'cast',target:target.id,kind:'disorient'})+perspectiveModes.filter(id=>!['classic','orthographic'].includes(id)).map(id=>button('Offer '+perspectiveName(id)+' briefly',{act:'perspectiveAction',op:'cast',target:target.id,kind:'offer',perspective:id})).join('')+'</div>':'')+'</section>';
}
export function perspectiveLessonMarkup(view,locked=false){
 if(!view)return '';
 const a=view.active,t=view.temporary,offers=view.offers??[];
 const active=a&&a.phase!=='complete',watch=active&&a.phase==='watch';
 const cue=watch?arrow[a.pattern?.[a.cueIndex??0]]??'•':'';
 const data=(op,extra={})=>' data-perspective-op="'+op+'" '+Object.entries(extra).map(([k,v])=>'data-'+k+'="'+esc(v)+'"').join(' ');
 return (active?'<section class="perspective-lesson" aria-label="Perspective training"><h3>'+esc(perspectiveName(a.perspective))+' training</h3><p>Round '+esc(a.round??1)+' / '+esc(a.rounds??3)+' · '+(watch?'Watch and remember the sequence':'Repeat the sequence in order')+'</p>'+
 (watch?'<div class="perspective-cue" aria-live="polite">'+cue+'</div>':'<div class="perspective-cue" aria-live="polite">'+esc(a.step??0)+' / '+esc(a.total??0)+'</div>')+
 '<div class="perspective-arrows">'+Object.entries(arrow).map(([symbol,v])=>'<button type="button" aria-label="'+esc(symbol)+'"'+data('repeat',{id:a.id,symbol})+(watch?' disabled':'')+'>'+v+'</button>').join('')+'</div><button type="button"'+data('cancel')+'>Cancel lesson</button></section>':'')+
 offers.map(o=>'<section class="perspective-offer"><p>'+esc(o.name??o.from)+' offers '+esc(perspectiveName(o.perspective))+(o.kind==='magic'?' briefly.': ' training.')+'</p><button type="button"'+data('accept',{id:o.id,accepted:true})+'>Accept</button> <button type="button"'+data('accept',{id:o.id,accepted:false})+'>Decline</button></section>').join('')+
 (t?'<p class="perspective-effect" role="status">'+esc(t.kind==='disorient'?'Disoriented: ': 'Temporary perspective: ')+esc(perspectiveName(t.perspective))+'</p>':'');
}
export function createPerspectiveHUD({getView,send,lock,viewMode}){
 const hud=document.createElement('div');hud.id='perspectiveHUD';hud.hidden=true;
 document.body.append(hud);
 let stamp='',busy=false,target='',magicOpen=false;
 const refresh=()=>{
  const view=getView(),m=viewMode(),motion=m==='first-person'||m==='third-person';
  const eligible=view?.bender?.unlocked&&m!=null;
  const targets=eligible?view.targets??[]:[];
  if(!targets.some(t=>t.id===target))target=targets[0]?.id??'';
  const magic=eligible?'<section class="perspective-magic"><button type="button" data-perspective-op="toggleMagic" aria-expanded="'+magicOpen+'">Perspective Bender '+(magicOpen?'−':'+')+'</button>'+(magicOpen?'<p>'+esc(view.bender.mana??'')+' mana · '+esc(view.bender.range??'')+' tiles</p><label>Target <select data-perspective-target>'+targets.map(t=>'<option value="'+esc(t.id)+'"'+(t.id===target?' selected':'')+'>'+esc(t.name)+(t.hostile?' · hostile':'')+'</option>').join('')+'</select></label><button type="button" data-perspective-op="cast" data-kind="disorient"'+(!target?' disabled':'')+'>Disorient</button><div class="perspective-arrows">'+perspectiveModes.filter(id=>!['classic','orthographic'].includes(id)).map(id=>'<button type="button" data-perspective-op="cast" data-kind="offer" data-perspective="'+id+'"'+(!target?' disabled':'')+'>'+esc(perspectiveName(id))+'</button>').join('')+'</div>':'')+'</section>':'';
  const shortcut=nextLearnedPerspective(view,view?.selected)!==null?' V cycles learned perspectives or returns to your normal view.':'';
  const markup=perspectiveLessonMarkup(view)+magic+(motion?'<div class="perspective-look"><b>'+esc(perspectiveName(m))+'</b> <button type="button" data-perspective-op="lock">'+(document.pointerLockElement?'Free mouse':'Lock mouse')+'</button><small>Unlocked: click an object to inspect. L to toggle mouse lock.'+shortcut+' On touch, drag two fingers to look.</small></div>':'');
  if(stamp!==markup){stamp=markup;hud.innerHTML=markup;}
  hud.hidden=!markup;
 };
 hud.addEventListener('change',e=>{if(e.target.matches('[data-perspective-target]'))target=e.target.value;});
 hud.addEventListener('click',async e=>{
  const b=e.target.closest('[data-perspective-op]');if(!b||busy)return;
  if(b.dataset.perspectiveOp==='lock'){lock();refresh();return;}
  if(b.dataset.perspectiveOp==='toggleMagic'){magicOpen=!magicOpen;refresh();return;}
  const {perspectiveOp:op,id,symbol,accepted,kind,perspective}=b.dataset;
  busy=true;try{await send({action:'perspective',op,...(id?{id}:{}),...(symbol?{symbol}:{}),...(accepted!==undefined?{accepted:accepted==='true'}:{}),...(op==='cast'?{target,kind,...(perspective?{perspective}:{})}:{})});}finally{busy=false;refresh();}
 });
 return {refresh,repeat(symbol){const a=getView()?.active;if(busy||a?.phase!=='repeat')return false;
  busy=true;void send({action:'perspective',op:'repeat',id:a.id,symbol}).finally(()=>{busy=false;refresh();});return true;
 }};
}
