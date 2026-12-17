// A local presentation preference, never a multiplayer permission.
const sessionKey='nan-solo-tools-v1';
const resumeKey='nan-solo-tools-update-v1';
const keys=['Numpad3','Numpad2','Numpad5','Numpad6','Numpad8','Numpad9','NumpadAdd'];
const taps=['releaseCheck','releasePull','firstDayOption','firstDayOption','firstDayOption','fullscreen','fullscreen'];
const textField='input,textarea,select,[contenteditable]:not([contenteditable="false"])';
export function mountSoloToolGate({doc=document,win=window,canUnlock=()=>true,title=()=>false,reveal=()=>{}}={}){
 const get=k=>{try{return win.sessionStorage.getItem(k);}catch{return null;}};
 const put=(k,v)=>{try{win.sessionStorage.setItem(k,v);}catch{}};
 const drop=k=>{try{win.sessionStorage.removeItem(k);}catch{}};
 let visible=get(sessionKey)==='1',right=false,left=false,step=0,press=null;
 const saved=Number(get(resumeKey)),age=Date.now()-saved;
 const reloading=win.performance?.getEntriesByType?.('navigation')?.[0]?.type==='reload';
 let tap=reloading&&saved>0&&age>=0&&age<120000?2:0;
 drop(resumeKey);
 const resetKeys=()=>{right=left=false;step=0;};
 const accept=()=>{
  if(visible)return;
  visible=true;put(sessionKey,'1');reveal();
 };
 win.addEventListener('keydown',e=>{
  // Once visible, leave the alternate Right Ctrl keypad chord for the realm camera.
  if(visible||!e.isTrusted||!canUnlock()){resetKeys();return;}
  if(e.code==='ControlRight'){if(!right)step=0;right=true;return;}
  if(e.code==='ControlLeft'){left=true;step=0;return;}
  if(!right||left||!e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.isComposing||e.target?.closest?.(textField)){
   step=0;return;
  }
  // Physical keypad codes work regardless of Num Lock. Consume only
  // this held-control keypad input, not regular number-row keys.
  if(!e.code?.startsWith('Numpad')){step=0;return;}
  e.preventDefault();e.stopImmediatePropagation();
  if(e.repeat)return;
  if(e.code!==keys[step]){step=Number(e.code===keys[0]);return;}
  if(++step===keys.length){step=0;accept();}
 },true);
 win.addEventListener('keyup',e=>{
  if(e.code==='ControlRight'){right=false;step=0;}
  if(e.code==='ControlLeft'){left=false;step=0;}
 },true);
 win.addEventListener('blur',resetKeys);
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)resetKeys();});
 const target=e=>e.target?.closest?.('button,a,input,select,summary');
 doc.addEventListener('pointerdown',e=>{
  const btn=target(e);press=e.isTrusted&&e.pointerType==='touch'&&btn?{btn}:null;
 },true);
 doc.addEventListener('pointercancel',()=>{press=null;},true);
 doc.addEventListener('click',e=>{
  const btn=target(e),isTouch=e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents===true||press?.btn===btn;
  press=null;
  if(!e.isTrusted||!btn)return;
  if(!title()||!isTouch){tap=0;return;}
  if(btn.id!==taps[tap]){tap=Number(btn.id===taps[0]);return;}
  if(++tap===taps.length){tap=0;accept();}
 },true);
 return {
  unlocked:()=>visible,
  awaitingUpdate:()=>title()&&tap===1,
  justTappedUpdate:()=>title()&&tap===2,
  carryAcrossUpdate(){if(title()&&tap===2)put(resumeKey,String(Date.now()));}
 };
}
