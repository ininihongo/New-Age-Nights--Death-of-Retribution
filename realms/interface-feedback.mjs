// Transient messages belong to the action that caused them, not to the panel's layout.
const surfaces='#dialog,#lobby,#gameMenu,#nearbyChat,#minimizedSheets,#warField,#firstDayTutorial,#heroHud,#shellActions,#socialInvites,#handStatus,[data-hud-id],[data-hud-panel]';
const controls='button,input,select,textarea,a[href],label,summary,[role="button"],[data-act],[data-war-ui]';
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

export function installInterfaceFeedback({doc=document,onActivate=()=>{}}={}){
 const win=doc.defaultView;
 let bubble=null,activation=null,shown=null,hideTimer=0;
 function anchor(control,event){
  if(event&&event.type==='click'&&((event.detail??0)>0||['mouse','touch','pen'].includes(event.pointerType))&&
   Number.isFinite(event.clientX)&&Number.isFinite(event.clientY))return {x:event.clientX,y:event.clientY};
  const rect=control?.getBoundingClientRect?.();
  return rect?.width&&rect?.height?{x:rect.left+rect.width/2,y:rect.top}:null;
 }
 function pointFor(event){
  const target=event?.target,control=event?.submitter??target?.closest?.(controls)??target;
  return anchor(control,event);
 }
 function hide(){
  win.clearTimeout(hideTimer);shown=null;
  if(!bubble)return;
  if(typeof bubble.hidePopover==='function'&&bubble.matches(':popover-open'))bubble.hidePopover();
  bubble.hidden=true;
 }
 function remember(event){
  const target=event.target,control=event.submitter??target?.closest?.(controls);
  if(!target?.closest?.(surfaces)||(!control&&event.type!=='submit'))return;
  // A click-initiated submit inherits the click, not the form's bounding box.
  const point=event.type==='submit'&&activation?activation:pointFor(event);
  if(!point)return;
  if(shown)hide();
  activation=point;onActivate(point,target);
  win.setTimeout(()=>{if(activation===point)activation=null;},0);
 }
 for(const event of ['click','submit','change'])doc.addEventListener(event,remember,true);
 function position(){
  if(!shown)return;
  const vv=win.visualViewport,left=vv?.offsetLeft??0,top=vv?.offsetTop??0,
   width=vv?.width??win.innerWidth,height=vv?.height??win.innerHeight;
  const pad=8,space=14;
  bubble.style.maxWidth=Math.max(1,Math.min(340,width-pad*2))+'px';
  const box=bubble.getBoundingClientRect(),{x,y}=shown;
  bubble.style.left=clamp(x-box.width/2,left+pad,left+width-box.width-pad)+'px';
  const above=y-box.height-space;
  bubble.style.top=clamp(above>=top+pad?above:y+space,top+pad,top+height-box.height-pad)+'px';
 }
 function show(message,point=activation){
  if(!point||typeof message!=='string'||!message.trim())return false;
  if(!bubble){
   bubble=doc.createElement('div');bubble.id='interfaceErrorToast';
   bubble.setAttribute('role','alert');
   Object.assign(bubble.style,{position:'fixed',inset:'auto',margin:'0',boxSizing:'border-box',zIndex:2147483647,
    pointerEvents:'none',border:'1px solid #e9968e',borderRadius:'8px',padding:'8px 11px',
    color:'#fff4ee',background:'rgba(46,22,23,.97)',boxShadow:'0 4px 16px #0008',
    font:'600 14px/1.35 system-ui, sans-serif',overflowWrap:'anywhere'});
  }
  const parent=doc.fullscreenElement??doc.body;
  if(!bubble.isConnected||!parent.contains(bubble))parent.append(bubble);
  if(typeof bubble.showPopover==='function'){
   if(!bubble.hasAttribute('popover'))bubble.setAttribute('popover','manual');
   // The top layer also keeps the error on top of modal dialogs and resized panes.
   if(!bubble.matches(':popover-open')){
    bubble.hidden=false;
    bubble.showPopover();
   }
  }else{
   const dialogs=doc.querySelectorAll('dialog[open]'),dialog=dialogs[dialogs.length-1];
   if(dialog&&parent.contains(dialog)&&bubble.parentNode!==dialog)dialog.append(bubble);
   if(!dialog&&bubble.parentNode!==parent)parent.append(bubble);
   bubble.hidden=false;
  }
  if(bubble.textContent!==message)bubble.textContent=message;
  shown=point;position();
  win.clearTimeout(hideTimer);
  hideTimer=win.setTimeout(hide,5500);
  return true;
 }
 win.addEventListener('resize',position);
 win.visualViewport?.addEventListener('resize',position);
 win.visualViewport?.addEventListener('scroll',position);
 doc.addEventListener('fullscreenchange',hide);
 return {show,hide,current:()=>activation,pointFor,pointFrom:control=>anchor(control)};
}
