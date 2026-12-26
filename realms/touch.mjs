export const TAP_WINDOW_MS=270,TAP_SLOP_PX=30;
export const TOUCH_INSPECT_HOLD_MS=1000,TOUCH_INSPECT_SLOP_PX=8;
const PINCH_SLOP_PX=10,MIN_PINCH_SPAN_PX=20;
export const TOUCH_PAN_HOLD_MS=180;
const PAN_SLOP_PX=8,PAN_ZOOM_SLOP_PX=5;
// A slight motion before the second contact is a common staggered pinch.
// Reserve the larger threshold only for an already established joystick.
const ACTIVE_STICK_PX=24,ANCHORED_PINCH_PX=24;

export function createTouchCameraGesture(a,b,now){
 const span=(a,b)=>Math.max(MIN_PINCH_SPAN_PX,Math.hypot(a.x-b.x,a.y-b.y));
 const center=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
 let first={...a},second={...b},lastCenter=center(a,b),lastSpan=span(a,b),anchorSpan=lastSpan,heldAt=now;
 let zooming=false,panning=false;
 return {
  rebase(a,b,now){
   first={...a};second={...b};lastCenter=center(a,b);lastSpan=span(a,b);anchorSpan=lastSpan;heldAt=now;
  },
  step(a,b,now){
   const c=center(a,b),d=span(a,b),gap=d-lastSpan;
   const dx=c.x-lastCenter.x,dy=c.y-lastCenter.y;
   const drift=Math.hypot(dx,dy);
   let panX=0,panY=0,zoom=0;
   if(!panning&&now-heldAt>=TOUCH_PAN_HOLD_MS&&drift>=PAN_SLOP_PX){
    const along=(p,ref)=>((p.x-ref.x)*dx+(p.y-ref.y)*dy)/drift;
    if(along(a,first)>=PAN_SLOP_PX/2&&along(b,second)>=PAN_SLOP_PX/2){
     panning=true;
     panX=dx*(1-PAN_SLOP_PX/drift);panY=dy*(1-PAN_SLOP_PX/drift);
    }
   }else if(panning){panX=dx;panY=dy;}
   const slop=panning?PAN_ZOOM_SLOP_PX:zooming?0:PINCH_SLOP_PX;
   if(gap&&Math.abs(gap)>=slop){
    zoom=Math.log(d/(lastSpan+(zooming||panning?0:Math.sign(gap)*slop)));
    lastSpan=d;zooming=true;
   }
   if(panning)lastCenter=c;
   else if(now-heldAt<TOUCH_PAN_HOLD_MS||Math.abs(d-anchorSpan)>=PAN_SLOP_PX){
    first={...a};second={...b};lastCenter=c;anchorSpan=d;
   }
   return {locked:panning||zooming,panX,panY,zoom};
  }
 };
}
// A touch attack temporarily owns facing; joystick steering continues to
// update the travel bearing underneath it without redirecting the strike.
export function touchFacingBearing(heading,pending,cue,time,fallback=null){
 if(pending)return pending;
 if(cue&&['melee','ranged','magic'].includes(cue.kind)&&cue.end>time&&
    Number.isFinite(cue.x)&&Number.isFinite(cue.y))return [cue.x,cue.y];
 return heading??fallback;
}
export function touchTravelBearing(heading,dx,dy){
 const length=Math.hypot(dx,dy);
 return length>1e-6?[dx/length,dy/length]:heading;
}

// Recognize two taps in roughly the same direction without issuing a
// gather/talk/door action on the first half of an intended attack.
export function createMapTapGesture({single,double,clock=()=>performance.now(),schedule=setTimeout,cancel=clearTimeout}){
 let pending=null;
 function clear(){if(pending)cancel(pending.timer);pending=null;}
 return {
  clear,
  tap(e,lane='primary',recognize=true){
   if(!recognize){clear();single(e);return;}
   const now=clock();
   if(pending){
    const a=pending;
    clear();
    if(a.lane===lane&&now-a.at<=TAP_WINDOW_MS&&Math.hypot(e.clientX-a.e.clientX,e.clientY-a.e.clientY)<=TAP_SLOP_PX){
     double(e);return;
    }
    single(a.e);
   }
   const next={e,at:now,lane,timer:null};
   pending=next;
   next.timer=schedule(()=>{
    if(pending!==next)return;
    pending=null;single(next.e);
   },TAP_WINDOW_MS);
  }
 };
}
function stopNativePlayPinch(canvas){
 const doc=canvas.ownerDocument;
 const game=canvas.closest('.game-shell'),dialog=doc.getElementById('dialog');
 // Pointer events plus touch-action handle normal browser behavior. Safari's
 // proprietary events and browsers that cancel pointers when taking over a
 // mixed canvas/HUD pinch need an early, non-passive multitouch fallback.
 const cancel=e=>{
  if(doc.body.dataset.playing==='true'&&e.cancelable&&
     (!e.touches||e.touches.length>1))e.preventDefault();
 };
 for(const target of [game,dialog])if(target){
  // Leave touchstart alone so offhand HUD taps can still produce clicks.
  for(const type of ['touchmove','gesturestart','gesturechange']){
   target.addEventListener(type,cancel,{capture:true,passive:false});
  }
 }
}
// The on-screen guard button toggles only for touch on a touch-first
// device. Use separate input sources so a touch release cannot lift a
// guard still being held on keyboard, mouse, or controller.
export function bindRealmBlockButton(button,{guard,active,canToggle,mobileTouch=()=>matchMedia('(pointer: coarse) and (hover: none)').matches}){
 let tap=null,hold=null;
 const capture=e=>{try{button.setPointerCapture?.(e.pointerId);}catch{}};
 button.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  if(e.pointerType==='touch'&&mobileTouch()){
   if(tap!==null||!canToggle())return;
   e.preventDefault();tap=e.pointerId;capture(e);return;
  }
  e.preventDefault();hold=e.pointerId;capture(e);guard('button',true);
 });
 button.addEventListener('pointerup',e=>{
  if(e.pointerId===tap){
   tap=null;
   const r=button.getBoundingClientRect();
   if(canToggle()&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)
    guard('touch-block',!active());
  }
  if(e.pointerId===hold){hold=null;guard('button',false);}
 });
 for(const type of ['pointercancel','lostpointercapture'])button.addEventListener(type,e=>{
  if(e.pointerId===tap)tap=null;
  if(e.pointerId===hold){hold=null;guard('button',false);}
 });
 return {cancelTap(){tap=null;}};
}

export function attachTouchControls({canvas,canPlay,canDouble=()=>true,canHold=()=>true,hold=()=>{},move,tap,doubleTap,pinchZoom=()=>{},panCamera=()=>{},sprintButton=null,canSprint=canPlay,toggleSprint=()=>{},sneakButton=null,canSneak=canPlay,toggleSneak=()=>{}}){
 stopNativePlayPinch(canvas);
 // Claim only a multi-touch start on the map early enough to avoid native
 // page zoom cancelling the pointer stream. Single and HUD taps stay intact.
 canvas.addEventListener('touchstart',e=>{
  if(canPlay()&&e.touches.length>=2&&e.cancelable)e.preventDefault();
 },{passive:false});
 const root=canvas.parentElement,layer=document.createElement('div');
 layer.className='touch-controls';layer.hidden=true;
 layer.innerHTML='<div class="touch-pad" hidden aria-hidden="true"><i></i></div>';
 const pad=layer.firstElementChild;
 const gestures=createMapTapGesture({single:e=>{if(canPlay())tap(e);},
  double:e=>{if(canPlay()&&canDouble(e))doubleTap(e);}});
 root.append(layer);
 let finger=null,touchSeen=false;
 const secondary=new Map(),contacts=new Map();
 let pinch=null,pinchLocked=false,pinchFrame=0;
 const coarse=matchMedia('(any-pointer: coarse)');
 const primaryTouch=sneakButton?matchMedia('(pointer: coarse) and (hover: none)'):null;
 // Sneak uses the primary mobile input, not merely the presence of a
 // touchscreen on a desktop or laptop. Consoles don't produce touch contacts.
 const sprintVisible=()=>!!(touchSeen||coarse.matches||navigator.maxTouchPoints>0)&&canSprint();
 const sneakVisible=()=>!!primaryTouch?.matches&&(touchSeen||navigator.maxTouchPoints>0)&&canSneak();
 const refreshActions=()=>{
  if(sprintButton)sprintButton.hidden=!sprintVisible();
  if(sneakButton)sneakButton.hidden=!sneakVisible();
 };
 function pressToggle(button,available,activate){
  if(!button)return;
  let held=null,lastTouch=-Infinity;
  button.addEventListener('pointerdown',e=>{
   if(e.pointerType!=='touch'||held!==null||!available())return;
   e.preventDefault();held=e.pointerId;
   button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('pointerup',e=>{
   if(e.pointerId!==held)return;
   held=null;e.preventDefault();lastTouch=performance.now();
   const r=button.getBoundingClientRect();
   if(available()&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)activate();
  });
  for(const kind of ['pointercancel','lostpointercapture'])button.addEventListener(kind,e=>{if(e.pointerId===held)held=null;});
  button.addEventListener('click',e=>{
   // A second finger beside the joystick fires once; suppress the
   // compatibility click, but keep assistive and keyboard activation.
   if(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents||e.detail>0&&performance.now()-lastTouch<500)return;
   if(available())activate();
  });
 }
 pressToggle(sprintButton,sprintVisible,toggleSprint);
 pressToggle(sneakButton,sneakVisible,toggleSneak);
 if(sprintButton||sneakButton)coarse.addEventListener?.('change',refreshActions);
 primaryTouch?.addEventListener?.('change',refreshActions);
 function cancelHold(){if(finger?.holdTimer!=null){clearTimeout(finger.holdTimer);finger.holdTimer=null;}}
 function clearStick(){cancelHold();finger=null;pad.hidden=true;move(0,0);}
 function reset(){
  if(pinchFrame)cancelAnimationFrame(pinchFrame);
  pinchFrame=0;clearStick();secondary.clear();contacts.clear();pinch=null;pinchLocked=false;gestures.clear();
 }
 function flushPinch(){
  if(pinchFrame)cancelAnimationFrame(pinchFrame);
  pinchFrame=0;
  if(!pinch||!canPlay())return;
  const a=contacts.get(pinch.first),b=contacts.get(pinch.second);
  if(!a||!b)return;
  const {locked,panX,panY,zoom}=pinch.camera.step(a,b,performance.now());
  if(!locked)return;
  if(!pinchLocked){
   pinchLocked=true;
   // Camera gestures cannot turn into character movement, taps, or
   // attacks when the first finger is lifted.
   gestures.clear();clearStick();secondary.clear();
  }
  if(zoom)pinchZoom(zoom);
  if(panX||panY)panCamera(panX,panY);
 }
 function steerPinch(id){
  if(!pinch||id!==pinch.first&&id!==pinch.second)return pinchLocked;
  // Both contacts may form an anchored pinch, even if the first finger
  // briefly began moving before the second landed. Never rebase away that
  // separation change. An established joystick keeps its offhand tap
  // unless enough span changes to indicate a deliberate camera gesture.
  if(!pinchLocked&&pinch.activeStick&&!secondary.get(pinch.second)?.dragged){
   const a=contacts.get(pinch.first),b=contacts.get(pinch.second);
   if(!a||!b||Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-pinch.initialSpan)<ANCHORED_PINCH_PX)return false;
  }
  // Pair the two pointer updates before interpreting their centroid and
  // separation, so a parallel drag isn't a series of tiny zooms.
  if(!pinchFrame)pinchFrame=requestAnimationFrame(flushPinch);
  return true;
 }
 function start(event){
  if(event.pointerType!=='touch'||!canPlay())return;
  event.preventDefault();
  touchSeen=true;layer.hidden=false;refreshActions();
  const id=event.pointerId;
  if(contacts.size>=4||contacts.has(id))return;
  contacts.set(id,{x:event.clientX,y:event.clientY});
  try{canvas.setPointerCapture(id);}catch{}
  if(pinchLocked)return;
  if(finger||secondary.size){
   if(finger){finger.usedForChord=true;cancelHold();}
   secondary.set(id,{x:event.clientX,y:event.clientY,dragged:false});
   if(finger&&!pinch){
    const started=performance.now();
    const a=contacts.get(finger.id),b=contacts.get(id);
    pinch={first:finger.id,second:id,started,initialSpan:Math.hypot(a.x-b.x,a.y-b.y),
     activeStick:finger.dragged&&Math.hypot(a.x-finger.x,a.y-finger.y)>=ACTIVE_STICK_PX,
     camera:createTouchCameraGesture(a,b,started)};
   }
   return;
  }
  const rect=root.getBoundingClientRect();
  const f=finger={id,x:event.clientX,y:event.clientY,dragged:false,usedForChord:false,inspected:false,holdTimer:null};
  if(canHold(event))f.holdTimer=setTimeout(()=>{
   f.holdTimer=null;
   if(finger!==f||f.dragged||f.usedForChord||contacts.size!==1||!canPlay()||!canHold(event))return;
   f.inspected=true;gestures.clear();
   hold({clientX:f.x,clientY:f.y,pointerType:'touch',button:0});
  },TOUCH_INSPECT_HOLD_MS);
  pad.style.left=((finger.x-rect.left)*root.clientWidth/Math.max(1,rect.width))+'px';
  pad.style.top=((finger.y-rect.top)*root.clientHeight/Math.max(1,rect.height))+'px';
 }
 function onMove(event){
  const point=contacts.get(event.pointerId);
  if(!point||!canPlay())return;
  point.x=event.clientX;point.y=event.clientY;
  const other=secondary.get(event.pointerId);
  if(other&&Math.hypot(point.x-other.x,point.y-other.y)>=9)other.dragged=true;
  if(steerPinch(event.pointerId)||other)return;
  if(!finger||event.pointerId!==finger.id||!canPlay())return;
  const dx=event.clientX-finger.x,dy=event.clientY-finger.y,d=Math.hypot(dx,dy);
  if(finger.inspected||d<TOUCH_INSPECT_SLOP_PX&&!finger.dragged)return;
  if(!finger.dragged){cancelHold();gestures.clear();}
  finger.dragged=true;pad.hidden=false;
  const radius=38,scale=Math.max(radius,d);
  pad.style.setProperty('--stick-x',(dx/scale*radius)+'px');
  pad.style.setProperty('--stick-y',(dy/scale*radius)+'px');
  move(d<6?0:dx/scale,d<6?0:dy/scale);
 }
 function end(event){
  if(!contacts.has(event.pointerId))return;
  if(pinch&&(event.pointerId===pinch.first||event.pointerId===pinch.second)){
   if(pinchFrame&&event.type==='pointerup')flushPinch();
   if(pinchFrame)cancelAnimationFrame(pinchFrame);
   pinchFrame=0;
   if(!pinchLocked&&!finger?.dragged&&performance.now()-pinch.started>=TOUCH_PAN_HOLD_MS){
    pinchLocked=true;gestures.clear();clearStick();secondary.clear();
   }
   pinch=null;
  }
  contacts.delete(event.pointerId);
  if(pinchLocked){
   if(!contacts.size)pinchLocked=false;
   return;
  }
  const other=secondary.get(event.pointerId);
  if(event.type!=='pointerup'&&(other||finger?.id===event.pointerId))gestures.clear();
  if(other){
   secondary.delete(event.pointerId);
   if(event.type==='pointerup'&&!other.dragged&&canPlay())gestures.tap(event,'secondary',canDouble(event));
   return;
  }
  if(!finger||event.pointerId!==finger.id)return;
  const isTap=event.type==='pointerup'&&!finger.dragged&&!finger.usedForChord&&!finger.inspected;
  clearStick();
  if(isTap&&canPlay())gestures.tap(event,'primary',canDouble(event));
 }
 canvas.addEventListener('pointerdown',start,{passive:false});
 canvas.addEventListener('pointermove',onMove);
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,end);
 const refresh=()=>{layer.hidden=!canPlay()||(!touchSeen&&!coarse.matches&&navigator.maxTouchPoints===0);if(layer.hidden)reset();refreshActions();};
 window.addEventListener('blur',reset);
 new MutationObserver(refresh).observe(document.getElementById('lobby'),{attributes:true,attributeFilter:['hidden']});
 refresh();
 return {reset,refreshActions};
}
