import {ELEMENTAL_CANTRIPS,resolveElementalOutcome} from './elemental-catalog.mjs';
import {spellCardStackKey} from './spell-media.mjs';

const recipeKey=e=>[...e].sort().join('');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kinds={spellDeck:'Card deck',parchmentRoll:'Parchment roll',spellScroll:'Scroll',spellCard:'Spell card'};
const tabs=[['scroll','Scrolls'],['card','Cards'],['deck','Decks'],['parchment','Parchment']];
const letterName=k=>ELEMENTAL_CANTRIPS[k]?.name??k;
const recipeText=r=>((r?.elements??[]).map(letterName).join(' + ')||'Unshaped mana')+' · '+(r?.duration??0)+'s';
const style=`
.spell-media-editor,.spell-media-list{display:grid;gap:.6rem;min-width:0;color:#e8dcc2}
.spell-media-editor h3,.spell-media-editor h4{margin:0;font-weight:650}
.spell-media-editor h3{font-size:1rem}.spell-media-editor h4{font-size:.88rem}
.spell-media-editor p{margin:.15rem 0;font-size:.82rem;line-height:1.4;color:#cfc9b8}
.spell-media-nav,.spell-media-controls,.spell-media-hand-actions,.spell-media-element-order{display:flex;align-items:center;flex-wrap:wrap;gap:.32rem}
.spell-media-nav button{flex:1 1 5.5rem}
.spell-media-editor button,.spell-media-hud button{box-sizing:border-box;min-width:0;min-height:2rem;margin:0;padding:.3rem .55rem;line-height:1.2;touch-action:manipulation;overflow-wrap:anywhere}
.spell-media-editor button[aria-pressed=true],.spell-media-hud button[aria-pressed=true]{border-color:#e6ca87;background:#58482e;color:#fff0cb}
.spell-media-editor button:disabled,.spell-media-hud button:disabled{opacity:.48;cursor:default}
.spell-media-editor button:focus-visible,.spell-media-hud button:focus-visible,.spell-media-editor select:focus-visible,.spell-media-editor input:focus-visible{outline:2px solid #f1d59a;outline-offset:1px}
.spell-media-fields{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:.6rem}
.spell-media-fields fieldset,.spell-media-box{min-width:0;margin:0;padding:.55rem;border:1px solid #a88e5980;border-radius:.4rem;background:#2d2a2088}
.spell-media-fields legend{font-size:.78rem;color:#edd39e;font-weight:bold}
.spell-media-editor label{display:grid;gap:.22rem;font-size:.78rem;min-width:0}
.spell-media-editor input,.spell-media-editor select{box-sizing:border-box;max-width:100%;min-width:0;padding:.32rem .42rem;margin:0}
.spell-media-editor [data-sm-field=duration]{width:6ch}
.spell-media-editor [data-sm-field=defensive]{min-width:auto;width:auto}
.spell-media-editor .spell-media-check{display:flex;align-items:center;gap:.4rem}
.spell-media-elements{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.3rem;margin:.35rem 0}
.spell-media-elements button{padding:.3rem .2rem;border-color:var(--element-color)}
.spell-media-element-order{min-height:2rem;margin:.4rem 0}
.spell-media-element-order span{flex:1 1 3rem;display:grid;place-items:center;border:1px dashed #b49d6c80;padding:.3rem;border-radius:.28rem;color:var(--element-color,#a4a094);font-size:.76rem}
.spell-media-target{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}
.spell-media-target label{flex:1 1 12rem}
.spell-media-info{padding:.55rem;border-left:3px solid #c5a363;background:#28291d96;color:#f1dcad}
.spell-media-info strong{display:block;font-size:.93rem}
.spell-media-info small{display:block;font-size:.77rem;color:#cfccbd;line-height:1.3}
.spell-media-editor [data-media-status]{min-height:1.1em;color:#e2c790;margin:.2rem 0;font-size:.83rem}
.spell-media-editor [data-media-status][data-error]{color:#ffb4a7}
.spell-media-list{grid-template-columns:minmax(0,1fr)}
.spell-media-row{display:flex;align-items:center;flex-wrap:wrap;gap:.36rem;border:1px solid #a88e595e;background:#211f1a83;border-radius:.3rem;padding:.4rem}
.spell-media-row strong,.spell-media-row small{display:block;overflow-wrap:anywhere}
.spell-media-row small{font-size:.73rem;color:#c4bdac}
.spell-media-row .spell-media-label{flex:1 1 9rem;min-width:0}
.spell-media-row[data-selected]{border-color:#dec183;background:#57472c80}
.spell-media-row[data-media-entry]{cursor:grab}
.spell-media-row[data-media-entry]:active{cursor:grabbing}
.spell-media-row.is-drag-target{outline:2px dashed #e7c784}
.spell-media-tag{display:inline-block;color:#f4d9a6;font-size:.7rem;font-weight:650;line-height:1.2}
.spell-media-columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.6rem}
.spell-media-columns section{min-width:0}
.spell-media-columns h4{margin-bottom:.35rem}
.spell-media-inventory-link{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.5rem;padding:.4rem .52rem;margin:.3rem 0;border:1px solid #aa8f6170;border-radius:.36rem;background:#483e2966;font-size:.8rem}
.spell-media-inventory-link span{flex:1 1 11rem}
.spell-media-hud[hidden],.spell-media-hud [hidden],.spell-media-editor [hidden]{display:none!important}
.minimal-shell .spell-media-hud{position:absolute;z-index:9;right:calc(var(--safe-right,0px) + .65rem);bottom:calc(var(--safe-bottom,0px) + 8.4rem);width:min(21rem,calc(100vw - var(--safe-left,0px) - var(--safe-right,0px) - 1.3rem));max-height:min(49vh,29rem);overflow:auto;overscroll-behavior:contain;display:grid;align-content:start;gap:.38rem;padding:.5rem;box-sizing:border-box;border:1px solid #baa16cb3;border-radius:.45rem;background:#24231def;color:#efe3c7;pointer-events:auto;scrollbar-width:thin}
.spell-media-hud header{display:flex;align-items:center;justify-content:space-between;gap:.4rem}
.spell-media-hud header strong{font-size:.9rem;overflow-wrap:anywhere}
.spell-media-hud header button{flex:none}
.spell-media-hud[data-hud-minimized]{width:max-content;overflow:hidden}
.spell-media-hud[data-hud-minimized] [data-sm-content],.spell-media-hud[data-hud-minimized] header strong{display:none}
.spell-media-hud [data-sm-content]{display:grid;gap:.4rem}
.spell-media-hud [data-sm-summary],.spell-media-hud [data-sm-instruction],.spell-media-hud [data-sm-queue],.spell-media-hud [data-sm-last]{font-size:.75rem;margin:0;line-height:1.3;overflow-wrap:anywhere}
.spell-media-hud [data-sm-summary]{color:#dfc990}.spell-media-hud [data-sm-instruction]{color:#c9c5b2}
.spell-media-hud [data-sm-queue]{color:#ffdda1}.spell-media-hud [data-sm-last]{color:#e7d794}
.spell-media-hud-cards{position:relative;min-width:0;height:8.25rem;isolation:isolate;touch-action:pan-y;margin:0 .9rem}
.spell-media-hud-cards[empty]{height:auto;min-height:2rem}
.spell-media-hud .spell-media-card{position:absolute;width:clamp(2.65rem,24%,3.85rem);height:5.05rem;left:var(--fan-x);bottom:calc(.35rem + var(--fan-arc) + var(--fan-rise,0rem));transform:translateX(calc(-1 * var(--fan-x))) rotate(var(--fan-angle));transform-origin:50% 90%;z-index:var(--fan-z);box-sizing:border-box;overflow:hidden;display:grid;grid-template-rows:auto 1fr auto;align-items:center;justify-items:center;gap:.13rem;text-align:center;background:linear-gradient(145deg,#efdfac,#c1a66d);color:#2a2014;border:1px solid #7b623c;border-top:3px solid var(--card-color,#d0b583);border-radius:.32rem;padding:.3rem .12rem;font-size:.64rem;font-weight:650;box-shadow:0 2px 5px #15130dcc;transition:bottom .16s ease-out,box-shadow .15s ease-out,filter .15s ease-out;touch-action:pan-y}
.spell-media-hud .spell-media-card b{display:block;font-size:.85rem;color:#473321}
.spell-media-hud .spell-media-card span:not(.sm-queue-num){overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.07}
.spell-media-hud .spell-media-card[aria-pressed=true]{--fan-rise:.65rem;z-index:30;background:linear-gradient(145deg,#fff1c9,#e1bb69);color:#392818;border-color:#ffe0a2;box-shadow:0 0 10px 3px #eac85a99,inset 0 0 0 2px #956a24}
.spell-media-hud .spell-media-card[data-sm-queued]{--fan-rise:1.35rem;z-index:calc(20 + var(--fan-z));border-color:#fff0ba;box-shadow:0 1px 8px #dcb35988,inset 0 0 0 1px #9f762e}
.spell-media-hud .spell-media-card[data-sm-queued][aria-pressed=true]{--fan-rise:1.35rem;z-index:50;box-shadow:0 0 12px 4px #f3ce6099,inset 0 0 0 2px #956a24}
.spell-media-hud .spell-media-card .sm-queue-num{position:absolute;right:1px;top:1px;background:#51361a;color:#fff6d3;border-radius:50%;min-width:1em;padding:.1rem;font-size:.72rem}
.spell-media-hud [data-sm-selection]{margin:0;padding:.22rem .38rem;background:#463b24aa;border-radius:.27rem;font-size:.77rem;line-height:1.25;overflow-wrap:anywhere;color:#f1d59a}
@media(prefers-reduced-motion:reduce){.spell-media-hud .spell-media-card{transition:none}}
.spell-media-hud [data-sm-list]{min-width:0}
.spell-media-hud-roll{display:grid;gap:.22rem;max-height:8rem;overflow:auto}
.spell-media-hud-roll button{text-align:left;background:#5b4c2e;color:#eadbb6;font-size:.74rem}
.spell-media-hud-roll button[aria-pressed=true]{background:#d0b982;color:#392a17}
.spell-media-hud progress{width:100%;accent-color:#d7ad65;height:.48rem}
.spell-media-hud .spell-media-cast-actions{display:flex;gap:.35rem}.spell-media-cast-actions button{flex:1}
.spell-media-hud .spell-media-cast-actions [data-sm-cast]{background:#4e442b}
.spell-media-hud .spell-media-burn{animation:sm-ink-burn 1s ease-out both}
.spell-media-hud .spell-media-burn-visual{display:inline-grid;place-items:center;min-height:1.45rem;padding:.15rem .42rem;border-radius:.15rem;background:#cfb780;color:#3b2914;border:1px solid #6d5431;font-size:.75rem;font-weight:bold;overflow-wrap:anywhere}
.spell-media-hud .spell-media-burn-visual span{animation:sm-erase-ink 1.5s ease-in both}
.spell-media-hud .spell-media-burn-visual[data-burn-card]{animation:sm-burn-card 1.5s ease-in both}
@keyframes sm-erase-ink{0%{opacity:1;color:#3b2914}25%{color:#be552c;text-shadow:0 0 2px #fa9}100%{opacity:0}}
@keyframes sm-burn-card{0%{opacity:1}40%{background:#9b4a24;box-shadow:0 0 8px #e5853b}100%{opacity:0;transform:translateY(-4px) scale(.9)}}
@keyframes sm-ink-burn{0%{color:#fff1c9;text-shadow:0 0 3px #fff;background:#86502755}40%{color:#ffb06c;text-shadow:0 0 8px #f98}100%{color:#d9cfae;background:transparent;text-shadow:none}}
@media(prefers-reduced-motion:reduce){.spell-media-hud .spell-media-burn,.spell-media-hud .spell-media-burn-visual,.spell-media-hud .spell-media-burn-visual span{animation:none}}
@media(max-width:680px){.spell-media-fields,.spell-media-columns{grid-template-columns:minmax(0,1fr)}.spell-media-hud{font-size:.8rem}.spell-media-hud-cards{height:7.85rem;margin:0 .65rem}.spell-media-hud .spell-media-card{height:4.7rem;width:clamp(2.45rem,24%,3.55rem)}}
@media(max-width:690px) and (min-height:480px),(pointer:coarse) and (orientation:portrait) and (min-height:480px){.minimal-shell .spell-media-hud:not([data-layout-custom]){bottom:calc(var(--safe-bottom,0px) + 233px);max-height:max(3rem,min(42dvh,calc(100dvh - var(--safe-top,0px) - var(--safe-bottom,0px) - 233px)));width:min(17rem,80vw)}.spell-media-editor button,.spell-media-hud button{min-height:2.4rem}}
@media(pointer:coarse) and (max-height:479px){.minimal-shell .spell-media-hud:not([data-layout-custom]){width:min(18rem,45vw);z-index:12;bottom:calc(var(--safe-bottom,0px) + 3.5rem);max-height:55dvh}}
`;
const actionButton=(label,op,attrs={},disabled=false)=>'<button type="button" data-sm-op="'+esc(op)+'"'+Object.entries(attrs).map(([k,v])=>' data-sm-'+k+'="'+esc(v)+'"').join('')+(disabled?' disabled':'')+'>'+esc(label)+'</button>';
const openButton=(label,kind='scroll',id=null)=>'<button type="button" data-act="spellMediaOpen" data-kind="'+esc(kind)+'"'+(id?' data-id="'+esc(id)+'"':'')+'>'+esc(label)+'</button>';
const available=v=>v?.items??[];
function groupedCards(rows){
 const groups=new Map();
 for(const r of rows){const key=spellCardStackKey({kind:r.kind,spellMedia:{entries:r.entries}})??r.id;
  if(!groups.has(key))groups.set(key,{...r,count:0});groups.get(key).count++;
 }
 return [...groups.values()];
}
const itemBy=(v,id)=>available(v).find(r=>r.id===id);
const cantripPreview=(elements,duration,defensive)=>{
 const r=resolveElementalOutcome(elements,duration,{focus:'grimoire'});
 const guarded=defensive&&elements.length>0&&r.kind==='spell';
 return {tier:r.tier,name:guarded?'Ward: '+r.name:r.name,
  description:guarded?'A ward absorbs incoming attacks.':r.effect?.summary??(r.kind==='golem'?'Summon a golem with the written elemental order.':r.reason??''),valid:r.kind!=='failure'&&(!defensive||guarded),offensive:!defensive&&r.kind==='spell'&&r.effect?.phases?.some(q=>q.damage>0||q.push||q.terrain||q.status?.some(r=>['burn','ignite','root','stagger','fear','slow','aim','poison','healBlock','sleep'].includes(r.id))&&!q.applyAllies)};
};
export function installSpellMediaUI({viewport,view,dispatch,canUse=()=>true,registerPanel,syncLayout,aim,openEditor,gameplayFocus=()=>{},thought=()=>{}}){
 const doc=viewport.ownerDocument,win=doc.defaultView;
 const css=doc.createElement('style');css.dataset.spellMediaStyle='';css.textContent=style;doc.head.append(css);
 const root=doc.createElement('section');root.className='spell-media-hud ui-surface';root.id='spellMediaHud';root.hidden=true;root.dataset.inPlay='';
 root.setAttribute('aria-label','Equipped spell media');root.innerHTML='<header><strong data-sm-title></strong><button type="button" data-sm-fold aria-expanded="true" aria-label="Minimize spell media">−</button></header><div data-sm-content><p data-sm-summary></p><div data-sm-list></div><p data-sm-selection hidden></p><p data-sm-queue hidden></p><div data-sm-progress hidden><progress max="1" value="0" aria-label="Cast progress"></progress><small></small></div><div class="spell-media-cast-actions"><button type="button" data-sm-queue-action>Queue selected</button><button type="button" data-sm-cast>Cast</button><button type="button" data-sm-interrupt hidden>Interrupt</button></div><p data-sm-instruction></p><p data-sm-last hidden role="status" aria-live="polite"></p><div data-sm-burn hidden class="spell-media-burn-visual" aria-hidden="true"><span></span></div><button type="button" data-sm-manage>Manage spell media</button></div>';
 viewport.append(root);registerPanel?.(root,'spellMediaCasting');
 const at=q=>root.querySelector(q),title=at('[data-sm-title]'),fold=at('[data-sm-fold]'),list=at('[data-sm-list]'),summary=at('[data-sm-summary]'),selection=at('[data-sm-selection]'),queue=at('[data-sm-queue]'),progress=at('[data-sm-progress]'),progressBar=progress.querySelector('progress'),progressText=progress.querySelector('small'),queueButton=at('[data-sm-queue-action]'),castButton=at('[data-sm-cast]'),interruptButton=at('[data-sm-interrupt]'),instruction=at('[data-sm-instruction]'),last=at('[data-sm-last]'),burn=at('[data-sm-burn]');
 const write=(el,v)=>{if(el.textContent!==String(v??''))el.textContent=String(v??'');};
 const hide=(el,v)=>{if(el.hidden!==v)el.hidden=v;};
 const read=()=>view?.()??null;
 const max=(v,m)=>m==='card'?(v?.limits?.cardSeconds??2):m==='scroll'?(v?.limits?.scrollSeconds??20):(v?.limits?.parchmentSeconds??40);
 const heldMedia=v=>itemBy(v,v?.equipped?.id);
 const editorDrafts=new Map();let editor=null,compact=false,lastSerial=null,hudStamp='',requesting=false,activeId=null,lastResponse='',lastTimer=0,lastNotice=null,wheelAccum=0,lastWheelAt=-Infinity,touchStart=null,suppressClickUntil=-Infinity;
 try{compact=win.localStorage.getItem('nan-spell-media-minimized')==='1';}catch{}
 function setFold(){root.toggleAttribute('data-hud-minimized',compact);fold.setAttribute('aria-expanded',String(!compact));fold.setAttribute('aria-label',compact?'Expand spell media':'Minimize spell media');write(fold,compact?'✦':'−');}
 setFold();fold.onclick=()=>{compact=!compact;setFold();try{win.localStorage.setItem('nan-spell-media-minimized',compact?'1':'0');}catch{}syncLayout?.();};
 function resultOf(result){return typeof result==='boolean'?{ok:result}:result??{ok:false};}
 async function invoke(op,extra={},from='hud'){
  if(from==='hud'&&(!canUse()||requesting))return {ok:false};
  const hud=from==='hud';
  if(hud)requesting=true;
  // Controls call authority; no local card consumption or estimated damage.
  try{
   const r=resultOf(await dispatch({action:'spellMedia',op,...extra},from));
   if(hud&&!r.ok){write(last,r.message??'Could not use spell media.');hide(last,false);}
   return r;
  }catch{
   if(hud){write(last,'Could not reach the realm.');hide(last,false);}
   return {ok:false,message:'Could not reach the realm.'};
  }finally{if(hud)requesting=false;sync();}
 }
 function isEquipped(kind){const e=read()?.equipped;return !!e&&(!kind||e.kind===kind);}
 function cast(extra){if(!isEquipped()||!canUse())return false;
  void invoke('cast',{...(aim?.()??{}),...extra});return true;
 }
 function queueSelected(entryId){if(!isEquipped('spellDeck')||!canUse())return false;
  void invoke('queue',entryId?{entryId}:{});return true;
 }
 function interrupt(){if(!read()?.casting)return false;void invoke('interrupt');return true;}
 queueButton.onclick=()=>{queueSelected();gameplayFocus();};
 castButton.onclick=()=>{cast();gameplayFocus();};interruptButton.onclick=()=>{interrupt();gameplayFocus();};
 root.addEventListener('contextmenu',e=>{if(isEquipped('spellDeck')){e.preventDefault();e.stopPropagation();queueSelected();}});
 at('[data-sm-manage]').onclick=()=>{const v=read(),k=v?.equipped?.kind;openEditor?.({kind:k==='spellDeck'?'deck':k==='parchmentRoll'?'parchment':'scroll',id:v?.equipped?.id});};
 list.addEventListener('click',e=>{
  if(e.timeStamp<suppressClickUntil)return;
  const b=e.target.closest('button[data-sm-entry]');if(!b||!canUse())return;
  const v=read(),id=v?.equipped?.id,entryId=b.dataset.smEntry;
  if(!id||!entryId||v.equipped.kind==='spellScroll')return;
  void invoke(v.equipped.kind==='spellDeck'?'selectCard':'select',v.equipped.kind==='spellDeck'?{entryId}:{id,entryId});
 });
 // Wheel input belongs to the card hand only while an actual deck is
 // equipped. The map caller uses this same handler before zoom.
 function cycle(direction){
  const v=read(),rows=v?.held??[];
  if(!v?.equipped||v.equipped.kind!=='spellDeck'||!canUse())return false;
  if(!rows.length||requesting||v.casting)return true;
  const i=rows.findIndex(r=>r.id===v.selectedCard),n=rows.length,next=i<0?(direction>0?0:n-1):(i+direction+n)%n;
  if(rows[next].id!==v.selectedCard)void invoke('selectCard',{entryId:rows[next].id});
  return true;
 }
 function wheel(e){
  if(!isEquipped('spellDeck')||!canUse())return false;
  // Preserve ordinary multi-touch pinch/browser gestures outside wheel input.
  // Trackpad scroll may arrive as several fractional packets.
  e.preventDefault();e.stopPropagation();
  const d=Math.abs(e.deltaX??0)>Math.abs(e.deltaY??0)?e.deltaX:e.deltaY,scale=e.deltaMode===1?16:e.deltaMode===2?120:1,delta=(d??0)*scale;
  if(Math.sign(delta)!==Math.sign(wheelAccum))wheelAccum=0;wheelAccum+=delta;
  const t=e.timeStamp??win.performance?.now?.()??Date.now();
  if(Math.abs(wheelAccum)>=30&&!requesting&&t-lastWheelAt>=65){cycle(Math.sign(wheelAccum));wheelAccum=0;lastWheelAt=t;}
  return true;
 }
 root.addEventListener('wheel',wheel,{passive:false});
 list.addEventListener('keydown',e=>{
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  if(cycle(e.key==='ArrowRight'?1:-1)){e.preventDefault();e.stopPropagation();}
 });
 list.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||!isEquipped('spellDeck'))return;
  touchStart={id:e.pointerId,x:e.clientX,y:e.clientY};
 });
 list.addEventListener('pointerup',e=>{
  if(touchStart?.id!==e.pointerId)return;
  const start=touchStart;touchStart=null;const dx=e.clientX-start.x,dy=e.clientY-start.y;
  if(Math.abs(dx)>24&&Math.abs(dx)>Math.abs(dy)*1.25){suppressClickUntil=e.timeStamp+500;e.preventDefault();e.stopPropagation();cycle(dx<0?1:-1);}
 });
 list.addEventListener('pointercancel',e=>{if(touchStart?.id===e.pointerId)touchStart=null;});
 function animateLast(v){
  const event=v?.last;
  if(!event||event.serial===lastSerial)return;
  // A snapshot may already contain the last completed cast at first equip.
  const seen=lastSerial!=null;lastSerial=event.serial;
  if(!seen&&!activeId)return;
  const card=['spellDeck','spellCard','card','deck'].includes(event.kind);
  lastResponse=(event.name??'Spell')+' · '+(event.inkOnly?'ink burned away'+(card?' · blank card returned':''):card?'card consumed':'scroll consumed');
  write(last,lastResponse);hide(last,false);last.classList.remove('spell-media-burn');void last.offsetWidth;last.classList.add('spell-media-burn');
  hide(burn,true);burn.toggleAttribute('data-burn-card',!event.inkOnly);write(burn.firstElementChild,event.name??'Spell');void burn.offsetWidth;hide(burn,false);
  win.clearTimeout(lastTimer);lastTimer=win.setTimeout(()=>{hide(last,true);hide(burn,true);last.classList.remove('spell-media-burn');},3200);
 }
 function sync(){
  const v=read(),e=v?.equipped,item=heldMedia(v),shown=!!(e&&item);
  const notice=v?.notice,noticeKey=notice?String(notice.serial)+':'+String(notice.at):null;
  if(noticeKey&&noticeKey!==lastNotice){lastNotice=noticeKey;thought(notice.text);}
  if(!v)lastNotice=null;
  if(!shown){
   if(v?.last&&activeId)animateLast(v);
   if(!root.hidden){root.hidden=true;activeId=null;hudStamp='';syncLayout?.();}
   if(v?.last)lastSerial=v.last.serial;
   if(editor?.root.isConnected)refreshEditor();
   return;
  }
  if(root.hidden){root.hidden=false;syncLayout?.();}
  if(activeId!==e.id){
   activeId=e.id;hudStamp='';wheelAccum=0;lastWheelAt=-Infinity;
   if(v.last)lastSerial=v.last.serial;
  }
  animateLast(v);
  const deck=e.kind==='spellDeck',roll=e.kind==='parchmentRoll',rows=deck?v.held??[]:item.entries??[],queued=v.queued??[],selected=deck?v.selectedCard:item.selectedId;
  write(title,deck?'Spell cards':roll?'Parchment roll':item.name??'Spell scroll');
  const handLimit=v.limits?.hand??5,deckLimit=v.limits?.deck??30,deckRemaining=Math.max(0,(item.cards?.length??0)-rows.length);
  write(summary,deck?rows.length+'/'+handLimit+' held · '+deckRemaining+' undrawn · '+queued.length+' queued · '+deckLimit+' capacity':roll?rows.length+'/10 written · '+max(v,'parchment')+'s per spell':'Single-use · '+max(v,'scroll')+'s maximum');
  const stamp=JSON.stringify([e.id,rows.map(r=>[r.id,r.name,r.duration,r.offensive,r.elements])]);
  if(stamp!==hudStamp){
   const current=doc.activeElement?.dataset?.smEntry;
   list.className=deck?'spell-media-hud-cards':'spell-media-hud-roll';
   list.toggleAttribute('empty',!rows.length);
   list.innerHTML=rows.map((r,i)=>{
    // Left-to-right draw order; the edges sit lower and tilt outward so
    // even a ten-card hand fits the mobile width as a true fan.
    const u=rows.length===1?.5:i/(rows.length-1),x=.5+(u-.5)*Math.min(.96,(rows.length-1)*.18),centered=2*u-1,arc=1-centered*centered,
     style=deck?' style="--fan-x:'+(x*100).toFixed(2)+'%;--fan-arc:'+(arc*.75).toFixed(2)+'rem;--fan-angle:'+(centered*9).toFixed(2)+'deg;--fan-z:'+(i+1)+';--card-color:'+esc(ELEMENTAL_CANTRIPS[r.elements?.[0]]?.color??'#b3a16e')+'"':'';
    return '<button type="button"'+(deck?' class="spell-media-card"':'')+style+' data-sm-entry="'+esc(r.id)+'"'+(!deck&&!roll?' disabled':'')+' aria-pressed="false" title="'+esc(recipeText(r)+' · '+(r.offensive?'Offensive':'Ink only'))+'">'+(deck?'<b>'+esc((r.elements??[]).join('')||'✦')+'</b><span>'+esc(r.name)+'</span><small>'+esc(r.duration)+'s</small><span class="sm-queue-num" hidden></span>':'<span>'+String(i+1)+'. </span>'+esc(r.name)+' · '+esc(r.duration)+'s')+'</button>';
   }).join('')||'<small>'+esc(deck?'No cards drawn yet.':'No spell recorded.')+'</small>';
   hudStamp=stamp;if(current)[...list.querySelectorAll('[data-sm-entry]')].find(b=>b.dataset.smEntry===current)?.focus({preventScroll:true});
  }
  // Highlight and queue transitions keep the same actual card nodes.
  for(const b of list.querySelectorAll('[data-sm-entry]')){
   const id=b.dataset.smEntry,on=id===selected,q=deck?queued.indexOf(id):-1;
   b.setAttribute('aria-pressed',String(on));b.toggleAttribute('data-sm-queued',q>=0);
   const badge=b.querySelector('.sm-queue-num');if(badge){hide(badge,q<0);if(q>=0)write(badge,q+1);}
  }
  const chosen=deck&&rows.find(r=>r.id===selected);
  hide(selection,!chosen);if(chosen)write(selection,chosen.name+' · '+recipeText(chosen)+(chosen.offensive?' · Consumed on cast':' · Ink only'));
  hide(queue,!deck||!queued.length);if(deck)write(queue,queued.length?'Queue: '+queued.map((id,i)=>(i+1)+'. '+(rows.find(r=>r.id===id)?.name??'Card')).join(' → '):'');
  hide(queueButton,!deck);queueButton.disabled=e.free===false||!selected||queued.includes(selected)||!!v.casting;
  castButton.disabled=e.free===false||!!v.casting||deck&&!queued.length||!deck&&!rows.length;
  write(castButton,deck?'Cast queue':roll?'Cast selected':'Cast scroll');
  hide(interruptButton,!v.casting);hide(progress,!v.casting);
  if(v.casting){const total=Math.max(.01,v.casting.duration??1),funded=Math.max(0,v.casting.fundedSeconds??0);progressBar.max=total;progressBar.value=Math.min(funded,total);write(progressText,(v.casting.name??'Casting')+' · '+funded.toFixed(1)+' / '+total+'s');}
  write(instruction,deck?'Wheel or swipe along the card fan, or tap a card. Block (Q/right-click) queues; aim and Attack (Space) casts in order. No mana. Draw '+(v.limits?.drawSeconds??.75).toFixed(2)+'s · Cast recovery '+(v.limits?.castSeconds??.65).toFixed(2)+'s · Power ×'+(v.limits?.power??1).toFixed(2)+'.':roll?'Click a written spell, aim, then Attack. Uses mana; successful casts burn the inscription. Interrupting preserves it.':'Aim and Attack. Successful casting consumes the scroll; interrupted casting does not.');
  if(e.free===false)write(instruction,'Free your other hand before casting.');
  else if(deck&&!rows.length&&!deckRemaining&&!v.casting)write(instruction,'This deck is empty. Refill it with recorded cards from your inventory.');
  if(editor?.root.isConnected)refreshEditor();
 }
 function inventoryMarkup(){
  const v=read();if(!v)return '';
  const n=available(v).length,blank=v.blank??{};
  return '<div class="spell-media-inventory-link"><span><strong>Spell media</strong> · '+esc(blank.paper??0)+' paper · '+esc(blank.blankSpellCard??0)+' blank cards · '+n+' recorded items</span>'+openButton('Write & manage spells')+'</div>';
 }
 function draftFor(context,v){
  const k=tabs.some(([x])=>context?.kind===x)?context.kind:'scroll',id=context?.id??'';
  const key=k+':'+id+':'+(context?.drop??'');let d=editorDrafts.get(key);
  if(!d){d={tab:k,container:id,drop:context?.drop??'',cardId:k==='card'?id:'',mode:'manual',selectedKnown:'',elements:['E'],duration:k==='card'?'2':'5',defensive:false};if(editorDrafts.size>=12)editorDrafts.delete(editorDrafts.keys().next().value);editorDrafts.set(key,d);}
  return d;
 }
 function renderEditor(host,context={}){
  delete host.dataset.rendered;
  const v=read();
  if(!v){host.innerHTML='<p class="dim">Spell media is not available in this realm.</p>';return;}
  const key=(context?.kind??'scroll')+':'+(context?.id??'')+':'+(context?.drop??'');
  if(editor?.root.isConnected&&host.contains(editor.root)&&editor.key===key){refreshEditor();return;}
  const panel=doc.createElement('section');panel.className='spell-media-editor';panel.dataset.spellMediaEditor='true';
  panel.innerHTML='<h3>Record and prepare magic</h3><p>Inscribe spells you know on physical media. Paper becomes a single-use scroll, cards fit in a deck, and parchment stores up to ten spells. The equipment and casting rules are enforced by the realm.</p><nav class="spell-media-nav" aria-label="Spell media categories">'+tabs.map(([k,n])=>'<button type="button" data-sm-tab="'+k+'">'+n+'</button>').join('')+'</nav><div data-sm-editor-body></div><p data-media-status role="status" aria-live="polite"></p>';
  host.replaceChildren(panel);
  editor={key,root:panel,draft:draftFor(context,v),body:panel.querySelector('[data-sm-editor-body]'),status:panel.querySelector('[data-media-status]'),stamp:'',tab:null,busy:false,dragging:null};
  panel.addEventListener('click',handleEditorClick);
  panel.addEventListener('change',handleEditorChange);
  panel.addEventListener('input',e=>{if(editor?.root!==panel||e.target.dataset.smField!=='duration')return;editor.draft.duration=e.target.value;updatePreview();});
  panel.addEventListener('dragstart',e=>{
   const r=e.target.closest('[data-media-entry]');if(!r||!editor||editor.busy)return;
   editor.dragging={id:r.dataset.mediaEntry,container:r.dataset.smId};e.dataTransfer?.setData('text/plain',r.dataset.mediaEntry);if(e.dataTransfer)e.dataTransfer.effectAllowed='move';
  });
  panel.addEventListener('dragover',e=>{const r=e.target.closest('[data-media-entry]');if(!r||!editor?.dragging||r.dataset.smId!==editor.dragging.container)return;e.preventDefault();r.classList.add('is-drag-target');});
  panel.addEventListener('dragleave',e=>e.target.closest('[data-media-entry]')?.classList.remove('is-drag-target'));
  panel.addEventListener('dragend',()=>{if(editor?.root===panel){editor.dragging=null;for(const n of panel.querySelectorAll('.is-drag-target'))n.classList.remove('is-drag-target');}});
  panel.addEventListener('drop',e=>{
   const r=e.target.closest('[data-media-entry]'),current=editor,drag=current?.dragging;
   if(!r||!drag||r.dataset.smId!==drag.container)return;e.preventDefault();r.classList.remove('is-drag-target');current.dragging=null;
   if(r.dataset.mediaEntry!==drag.id)void submitEditor('reorder',{id:drag.container,entryId:drag.id,index:Number(r.dataset.smIndex)});
  });
  refreshEditor(true);
 }
 function tabItems(v,k){const kind=k==='scroll'?'spellScroll':k==='card'?'spellCard':k==='deck'?'spellDeck':'parchmentRoll';return available(v).filter(r=>r.kind===kind);}
 function targetContainer(v,d){return tabItems(v,d.tab).find(i=>i.id===d.container)??tabItems(v,d.tab)[0]??null;}
 function selectionMarkup(v,d){
  if(d.tab!=='deck'&&d.tab!=='parchment')return '';
  const rows=tabItems(v,d.tab),target=targetContainer(v,d),kind=d.tab==='deck'?'spellDeck':'parchmentRoll',name=kinds[kind];
  if(target)d.container=target.id;
  return '<div class="spell-media-box spell-media-target"><label>'+name+'<select data-sm-field="container" aria-label="'+name+'">'+rows.map((r,i)=>'<option value="'+esc(r.id)+'"'+(r.id===target?.id?' selected':'')+'>'+esc(r.name??name)+' '+(rows.length>1?'#'+(i+1):'')+'</option>').join('')+(rows.length?'':'<option value="" selected>No '+name.toLowerCase()+' owned</option>')+'</select></label>'+actionButton('Prepare blank '+name.toLowerCase()+' ('+(v.blank?.[kind]??0)+')','bind',{kind},!(v.blank?.[kind]>0))+
   (target?equipButtons(v,target):'')+'</div>';
 }
 function equipButtons(v,item){return v.equipped?.id===item.id?actionButton('Stow','unequip',{id:item.id}):actionButton('Equip right','equip',{id:item.id,slot:'right'})+actionButton('Equip left','equip',{id:item.id,slot:'left'});}
 function entryLabel(r,extra=''){return '<span class="spell-media-label"><strong>'+esc(r.name??'Written spell')+'</strong><small>'+esc(recipeText(r))+' · '+esc(r.defensive?'Ward':r.offensive?'Offensive':'Utility / ink only')+(extra?' · '+esc(extra):'')+'</small></span>';}
 function recordMarkup(v,d){
  const kind=d.tab,limit=max(v,kind),options=(v.known??[]).filter(r=>r.duration<=limit);
  const target=kind==='parchment'?targetContainer(v,d):null;
  const count=kind==='scroll'?v.blank?.paper??0:kind==='card'?v.blank?.blankSpellCard??0:target?.entries?.length??0;
  const summary=kind==='card'&&(d.drop||d.cardId)?'Inscribe the selected card in place · '+limit+'s maximum':kind==='scroll'?count+' paper available · 20s maximum':kind==='card'?count+' blank cards available · '+limit+'s maximum ('+(v.limits?.cardRankSeconds??2)+'s ranks + '+(v.limits?.cardUpgradeSeconds??0)+'s magical upgrades)':target?count+'/10 inscriptions · '+limit+'s maximum per spell':'Prepare and select a parchment roll.';
  return '<div class="spell-media-box"><h4>Write '+(kind==='scroll'?'a scroll':kind==='card'?'a card':'an inscription')+'</h4><p>'+esc(summary)+'</p>'+(kind==='card'&&(d.cardId||d.drop)?actionButton('Write a new blank card','newCard'):'')+'<div class="spell-media-fields"><fieldset><legend>Choose a spell</legend><label>Source<select data-sm-field="mode"><option value="manual"'+(d.mode==='manual'?' selected':'')+'>Compose elemental recipe</option><option value="learned"'+(d.mode==='learned'?' selected':'')+'>Known recipes &amp; learned abilities</option></select></label><div data-sm-manual'+(d.mode==='manual'?'':' hidden')+'><div class="spell-media-elements">'+Object.entries(ELEMENTAL_CANTRIPS).map(([k,r])=>'<button type="button" data-sm-element="'+esc(k)+'" style="--element-color:'+esc(r.color)+'" title="Add '+esc(r.name)+'">'+esc(r.name)+'</button>').join('')+'</div><div class="spell-media-element-order" data-sm-elements></div><div class="spell-media-controls">'+actionButton('Remove last','pop')+actionButton('Clear','clear')+'</div></div><label data-sm-learned'+(d.mode==='learned'?'':' hidden')+'>Known spell<select data-sm-field="known" aria-label="Known spell"><option value="">Choose a learned spell</option>'+options.map(r=>'<option value="'+esc(r.id)+'"'+(r.id===d.selectedKnown?' selected':'')+'>'+esc(r.name)+' · '+esc(r.duration)+'s</option>').join('')+'</select></label></fieldset><fieldset><legend>Inscription</legend><label>Cast duration (seconds)<input data-sm-field="duration" type="number" min="0" max="'+limit+'" step="1" value="'+esc(d.duration)+'" inputmode="numeric"></label><label class="spell-media-check"><input data-sm-field="defensive" type="checkbox"'+(d.defensive?' checked':'')+'> Defensive ward</label><p>'+esc(kind==='card'?'Intelligence, Perception and Agility determine imprint capacity. Selected mana, spellcraft, ward and elemental mastery upgrades increase it further, to 99s. Cards cast without mana; offensive cards burn up, other cards return blank.':kind==='scroll'?'A scroll is destroyed only after a successful cast.':'Casting burns away the written ink, not the parchment itself.')+'</p><div class="spell-media-info"><strong data-sm-preview-name></strong><small data-sm-preview-description></small></div>'+actionButton(kind==='scroll'?'Inscribe scroll':kind==='card'?'Inscribe card':'Record spell','record')+'</fieldset></div></div>';
 }
 function listMarkup(v,d){
  const rows=tabItems(v,d.tab),target=targetContainer(v,d);
  if(d.tab==='deck'){
   const cards=(target?.cards??[]),free=groupedCards(tabItems(v,'card')),hand=v.equipped?.id===target?.id?v.held?.length??0:0,cap=v.limits?.deck??30;
   return '<div class="spell-media-columns"><section class="spell-media-box"><h4>Deck order · '+cards.length+' / '+cap+'</h4><p>Draws from the top. '+hand+' card(s) currently held. Move cards using arrows or drag.</p><div class="spell-media-list" data-panel-scroll="spell-deck-order">'+(target?cards.map((r,i)=>'<article class="spell-media-row" draggable="true" data-media-entry="'+esc(r.id)+'" data-sm-id="'+esc(target.id)+'" data-sm-index="'+i+'">'+entryLabel(r,'#'+(i+1))+actionButton('↑','reorder',{id:target.id,entry:r.id,index:i-1},i===0)+actionButton('↓','reorder',{id:target.id,entry:r.id,index:i+1},i===cards.length-1)+actionButton('Remove','deckRemove',{id:target.id,card:r.id})+'</article>').join('')||'<p>No cards in this deck.</p>':'<p>Select a deck first.</p>')+'</div></section><section class="spell-media-box"><h4>Loose recorded cards</h4><p>Only cards in your inventory can be put in a deck.</p><div class="spell-media-list" data-panel-scroll="spell-deck-cards">'+free.map(r=>'<article class="spell-media-row">'+entryLabel(r.entries?.[0]??r,'×'+r.count)+actionButton('Add one','deckAdd',{id:target?.id??'',card:r.id},!target||cards.length>=cap)+'</article>').join('')+(free.length?'':'<p>Inscribe cards to fill a deck.</p>')+'</div></section></div>';
  }
  if(d.tab==='parchment'){
   const spells=target?.entries??[];
   return '<section class="spell-media-box"><h4>Written spells · '+spells.length+'/10</h4><p>Priority order can be changed with the arrows or drag. Select the spell you want to cast when equipped.</p><div class="spell-media-list" data-panel-scroll="spell-parchment-order">'+spells.map((r,i)=>'<article class="spell-media-row" draggable="true" data-media-entry="'+esc(r.id)+'" data-sm-id="'+esc(target.id)+'" data-sm-index="'+i+'"'+(r.id===target.selectedId?' data-selected':'')+'>'+entryLabel(r,'#'+(i+1))+actionButton(r.id===target.selectedId?'Selected':'Select','select',{id:target.id,entry:r.id},r.id===target.selectedId)+actionButton('↑','reorder',{id:target.id,entry:r.id,index:i-1},i===0)+actionButton('↓','reorder',{id:target.id,entry:r.id,index:i+1},i===spells.length-1)+'</article>').join('')+(spells.length?'':'<p>No recorded spells yet.</p>')+'</div></section>';
  }
  return '<section class="spell-media-box"><h4>Recorded '+(d.tab==='scroll'?'scrolls':'cards')+' · '+rows.length+'</h4><div class="spell-media-list" data-panel-scroll="spell-media-stock">'+(d.tab==='card'?groupedCards(rows):rows).map(r=>'<article class="spell-media-row"'+(v.equipped?.id===r.id?' data-selected':'')+'>'+entryLabel(r.entries?.[0]??r,r.count?'×'+r.count:'')+(d.tab==='scroll'?equipButtons(v,r):actionButton('Edit one','editCard',{id:r.id})+'<span class="spell-media-tag">Deck-ready</span>')+'</article>').join('')+(rows.length?'':'<p>No recorded spells of this media type yet.</p>')+'</div></section>';
 }
 function refreshEditor(force=false){
  const e=editor,v=read();if(!e||!e.root.isConnected||!v)return;
  const d=e.draft;for(const b of e.root.querySelectorAll('[data-sm-tab]'))b.setAttribute('aria-pressed',String(b.dataset.smTab===d.tab));
  const stamp=JSON.stringify([d.tab,d.container,d.drop,d.cardId,v.ground,v.blank,v.equipped,v.limits?.deck,v.limits?.hand,v.limits?.cardSeconds,v.limits?.cardRankSeconds,v.limits?.cardUpgradeSeconds,v.held?.length,available(v).map(r=>[r.id,r.kind,r.selectedId,r.entries?.map(x=>[x.id,x.name]),r.cards?.map(x=>[x.id,x.name])]),(v.known??[]).map(r=>[r.id,r.duration])]);
  if(force||e.stamp!==stamp||e.tab!==d.tab){
   const active=doc.activeElement?.dataset?.smField;
   e.tab=d.tab;e.stamp=stamp;
   e.body.innerHTML=selectionMarkup(v,d)+(d.tab==='deck'?'':recordMarkup(v,d))+listMarkup(v,d);
   if(active)e.body.querySelector('[data-sm-field="'+active+'"]')?.focus({preventScroll:true});
  }
  updatePreview();
 }
 function updatePreview(){
  const e=editor,v=read();if(!e||!v||e.tab==='deck')return;
  const d=e.draft,manual=d.mode==='manual',limit=max(v,d.tab),target=targetContainer(v,d);
  const chosen=(v.known??[]).find(r=>r.id===d.selectedKnown&&r.duration<=limit),duration=manual?Number(d.duration):chosen?.duration;
  const box=e.body.querySelector('[data-sm-manual]');if(!box)return;
  box.hidden=!manual;e.body.querySelector('[data-sm-learned]').hidden=manual;
  const input=e.body.querySelector('[data-sm-field=duration]'),ward=e.body.querySelector('[data-sm-field=defensive]');
  input.disabled=!manual||e.busy;ward.disabled=!manual||e.busy;
  if(!manual&&chosen)input.value=String(chosen.duration);else if(manual&&input.value!==d.duration&&doc.activeElement!==input)input.value=d.duration;
  ward.checked=manual?d.defensive:!!chosen?.defensive;
  const letters=v.elementLetters??Object.keys(ELEMENTAL_CANTRIPS);
  for(const b of e.body.querySelectorAll('[data-sm-element]'))b.disabled=e.busy||d.elements.length>=3||!letters.includes(b.dataset.smElement);
  e.body.querySelector('[data-sm-op=pop]').disabled=e.busy||!d.elements.length;e.body.querySelector('[data-sm-op=clear]').disabled=e.busy||!d.elements.length;
  const ordered=e.body.querySelector('[data-sm-elements]'),orderedMarkup=[0,1,2].map(i=>'<span style="--element-color:'+esc(ELEMENTAL_CANTRIPS[d.elements[i]]?.color??'#a4a094')+'">'+esc(i+1)+'. '+esc(letterName(d.elements[i])??'Empty')+'</span>').join('');
  if(ordered.innerHTML!==orderedMarkup)ordered.innerHTML=orderedMarkup;
  const validDuration=Number.isInteger(duration)&&duration>=0&&duration<=limit&&(manual?d.duration.trim()!=='':!!chosen);
  const outcome=!validDuration?{valid:false,name:'Choose a valid spell duration',description:'This medium can hold up to '+limit+' seconds.'}:manual?cantripPreview(d.elements,duration,d.defensive):{valid:!!chosen,name:chosen?.name,description:chosen?recipeText(chosen):''};
  // The authoritative knowledge list is already bounded to available recipes.
  // A manually composed tier must match a known recipe tier; ordering remains
  // selectable even when it affects a golem's resulting identity.
  if(manual&&outcome.valid&&!(v.known??[]).some(r=>!r.proceduralId&&recipeKey(r.elements??[])===recipeKey(d.elements)&&(r.tier??resolveElementalOutcome(r.elements,r.duration,{focus:'grimoire'}).tier)===outcome.tier)){
   outcome.valid=false;outcome.description='This spell tier has not been unlocked. Choose a lower duration or improve the relevant SPECIAL stat.';
  }
  write(e.body.querySelector('[data-sm-preview-name]'),outcome.name);write(e.body.querySelector('[data-sm-preview-description]'),outcome.description);
  const space=d.tab==='scroll'?v.blank?.paper>0:d.tab==='card'?(d.drop?!!(v.ground?.id===d.drop&&(v.ground?.blank>0||v.ground?.written)):d.cardId?!!itemBy(v,d.cardId):v.blank?.blankSpellCard>0):target&&(target.entries?.length??0)<10;
  e.body.querySelector('[data-sm-op=record]').disabled=e.busy||!outcome.valid||!space;
 }
 function handleEditorChange(event){
  const e=editor,field=event.target.dataset.smField;if(!e||e.busy||!field)return;
  const d=e.draft,t=event.target;
  if(field==='container'){d.container=t.value;refreshEditor(true);}
  if(field==='mode'){d.mode=t.value;updatePreview();}
  if(field==='known'){d.selectedKnown=t.value;updatePreview();}
  if(field==='duration'){d.duration=t.value;updatePreview();}
  if(field==='defensive'){d.defensive=t.checked;updatePreview();}
 }
 function handleEditorClick(event){
  const e=editor,b=event.target.closest('button');if(!e||!b||b.disabled||e.busy||!e.root.contains(b))return;
  const d=e.draft,v=read();
  if(b.dataset.smTab){if(d.tab!==b.dataset.smTab){d.tab=b.dataset.smTab;d.container='';d.drop='';d.cardId='';d.mode='manual';d.selectedKnown='';d.duration=d.tab==='card'?'2':'5';write(e.status,'');refreshEditor(true);}return;}
  if(b.dataset.smElement){if(d.elements.length<3)d.elements.push(b.dataset.smElement);updatePreview();return;}
  const op=b.dataset.smOp;
  if(op==='newCard'){d.cardId='';d.drop='';refreshEditor(true);return;}
  if(op==='editCard'){d.cardId=b.dataset.smId;d.drop='';refreshEditor(true);return;}
  if(op==='pop'||op==='clear'){if(op==='clear')d.elements=[];else d.elements.pop();updatePreview();return;}
  if(op==='record'){
   const learned=d.mode==='learned'?(v.known??[]).find(r=>r.id===d.selectedKnown):null;
   const fields={media:d.tab,...(d.tab==='parchment'?{id:targetContainer(v,d)?.id}:d.tab==='card'&&d.drop?{drop:d.drop}:d.tab==='card'&&d.cardId?{id:d.cardId}:{}),
    elements:[...(learned?.elements??d.elements)],duration:learned?.duration??Number(d.duration),defensive:learned?.defensive??d.defensive,...(learned?.proceduralId?{proceduralId:learned.proceduralId}:{})};
   void submitEditor('record',fields);return;
  }
  if(!op)return;
  const fields=Object.fromEntries(['id','kind','slot'].filter(k=>typeof b.dataset['sm'+k[0].toUpperCase()+k.slice(1)]==='string').map(k=>[k,b.dataset['sm'+k[0].toUpperCase()+k.slice(1)]]));
  if(b.dataset.smEntry)fields.entryId=b.dataset.smEntry;if(b.dataset.smCard)fields.cardId=b.dataset.smCard;
  if(b.dataset.smIndex!=null)fields.index=Number(b.dataset.smIndex);
  void submitEditor(op,fields);
 }
 async function submitEditor(op,fields){
  const e=editor;if(!e||e.busy)return;
  e.busy=true;e.status.removeAttribute('data-error');write(e.status,'Working…');
  for(const b of e.body.querySelectorAll('button'))b.disabled=true;
  const r=await invoke(op,fields,'editor');
  if(editor!==e)return;
  e.busy=false;if(!r.ok)e.status.dataset.error='';else e.status.removeAttribute('data-error');
  write(e.status,r.message??(r.ok?'Change saved.':'That change could not be made.'));
  refreshEditor(true);
 }
 function open(context){openEditor?.(context);return true;}
 return {sync,inventoryMarkup,renderEditor,open,isEquipped,cast,queueSelected,interrupt,wheel,cycle,root,lastResponse:()=>lastResponse};
}
