const PREFS='ashen-realms-display-v1';
const layouts=new Set(['windowed','borderless','fullscreen']);
export const SIZE_LIMITS=Object.freeze({width:4096,height:4096,pixels:8_847_360,minWidth:320,minHeight:180});
export const defaultDisplay=Object.freeze({mode:'windowed',resolution:'auto',width:1920,height:1080});
const dimension=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
export function displaySettings(o){
 if(!o||!layouts.has(o.mode)||!['auto','custom'].includes(o.resolution))return null;
 const w=o.width,h=o.height,l=SIZE_LIMITS;
 if(!dimension(w,l.minWidth,l.width)||!dimension(h,l.minHeight,l.height)||w*h>l.pixels)return null;
 return {mode:o.mode,resolution:o.resolution,width:w,height:h};
}
export function displayGeometry(areaWidth,areaHeight,dpr,prefs,{handheld=false}={}){
 const areaW=Math.max(1,Number(areaWidth)||1),areaH=Math.max(1,Number(areaHeight)||1);
 if(prefs.resolution==='custom'){
  const widthFits=areaW*prefs.height<=areaH*prefs.width;
  return {width:prefs.width,height:prefs.height,cssWidth:widthFits?areaW:areaH*prefs.width/prefs.height,
   cssHeight:widthFits?areaW*prefs.height/prefs.width:areaH};
 }
 const l=SIZE_LIMITS,scale=Math.min(handheld?1.25:1.75,Number(dpr)||1,l.width/areaW,l.height/areaH,Math.sqrt(l.pixels/(areaW*areaH)));
 return {width:Math.max(1,Math.floor(areaW*scale)),height:Math.max(1,Math.floor(areaH*scale)),cssWidth:areaW,cssHeight:areaH};
}
// A pinch may already have scaled the page before a player enters the game,
// or platform accessibility zoom can still win over the gesture guard. Keep
// the game and its HUD aligned with the visible rectangle without changing
// the browser's scale setting or the layout of the main menu.
function fitZoomedPlayViewport(root){
 const doc=root.ownerDocument,visual=doc.defaultView?.visualViewport;
 if(!visual)return;
 let frame=0,last='';
 const sync=()=>{
  frame=0;
  const mobile=doc.defaultView.navigator.maxTouchPoints>0;
  const fit=mobile&&doc.body.dataset.playing==='true'&&visual.scale>1.01&&visual.width>0&&visual.height>0;
  const pose=fit?[visual.offsetLeft,visual.offsetTop,visual.width,visual.height,1/visual.scale]:[];
  if(pose.join('|')===last)return;
  last=pose.join('|');
  if(!fit){delete root.dataset.playVisualZoom;return;}
  for(const [i,axis] of ['x','y','w','h','inverse'].entries()){
   root.style.setProperty('--play-vv-'+axis,pose[i]+(axis==='inverse'?'':'px'));
  }
  root.dataset.playVisualZoom='true';
 };
 const queue=()=>{if(!frame)frame=requestAnimationFrame(sync);};
 visual.addEventListener('resize',queue,{passive:true});
 visual.addEventListener('scroll',queue,{passive:true});
 doc.addEventListener('fullscreenchange',queue);
 new MutationObserver(queue).observe(doc.body,{attributes:true,attributeFilter:['data-playing']});
 sync();
}
export function createDisplay(root,viewport,canvas,ctx,storageKey=k=>k){
 const prefsKey=storageKey(PREFS);
 const doc=root.ownerDocument;
 fitZoomedPlayViewport(root);
 let prefs={...defaultDisplay};
 try{
  const local=JSON.parse(globalThis.localStorage.getItem(prefsKey));
  if(displaySettings(local)&&local.mode!=='fullscreen')prefs=local;
 }catch{}
 let layout=prefs.mode,returnTo=layout,dirty=true,box=null,dpr=null;
 const keyboard=doc.defaultView?.navigator?.keyboard;
 const canLockEscape=typeof keyboard?.lock==='function'&&typeof keyboard.unlock==='function';
 let escapeRequest=null;
 function releaseEscape(){
  if(!escapeRequest)return;
  escapeRequest=null;
  try{keyboard.unlock();}catch{/* Already unlocked by the browser. */}
 }
 function captureEscape(){
  if(!canLockEscape||escapeRequest||doc.fullscreenElement!==root)return;
  const request={};escapeRequest=request;
  try{
   // Capture only Escape, not browser shortcuts or OS controls. The
   // browser can deny permission and retains its own emergency exit.
   void keyboard.lock(['Escape']).then(()=>{
    if(doc.fullscreenElement!==root&&escapeRequest===request)releaseEscape();
   },()=>{});
  }catch{/* Keep ordinary browser fullscreen. */}
 }
 const saved=()=>{try{globalThis.localStorage.setItem(prefsKey,JSON.stringify(prefs));}catch{}};
 const present=()=>{root.dataset.display=layout;dirty=true;};
 const leaving=()=>{
  if(doc.fullscreenElement!==root){
   releaseEscape();
   if(layout==='fullscreen'){layout=returnTo;present();}
  }
 };
 doc.addEventListener('fullscreenchange',leaving);
 globalThis.addEventListener('resize',()=>{dirty=true;});
 new ResizeObserver(()=>{dirty=true;}).observe(viewport);
 present();
 const primary=globalThis.matchMedia?.('(pointer: coarse)');
 const touchPrimary=()=>globalThis.navigator?.maxTouchPoints>0&&primary?.matches===true;
 function resize(camera,{fullQuality=false}={}){
  const handheld=touchPrimary();
  camera.handheld=handheld;
  const ratio=globalThis.devicePixelRatio||1;
  const density=ratio+'/'+Number(handheld&&!fullQuality);
  if(!dirty&&dpr===density)return;
  dirty=false;dpr=density;
  const {width,height,cssWidth,cssHeight}=displayGeometry(viewport.clientWidth,viewport.clientHeight,ratio,prefs,{handheld:handheld&&!fullQuality});
  if(!box||box.cssWidth!==cssWidth)canvas.style.width=cssWidth+'px';
  if(!box||box.cssHeight!==cssHeight)canvas.style.height=cssHeight+'px';
  if(canvas.width!==width)canvas.width=width;
  if(canvas.height!==height)canvas.height=height;
  camera.w=Math.max(1,cssWidth);camera.h=Math.max(1,cssHeight);
  ctx.setTransform(width/camera.w,0,0,height/camera.h,0,0);
  box={width,height,cssWidth,cssHeight};
 }
 async function apply(values,fromFullscreenButton=false){
  const next=displaySettings(values);
  if(!next)return {ok:false,message:'Use a whole-number resolution from 320 × 180 up to 4096 pixels per side, at most 8.85 million pixels total.'};
  if(next.mode==='fullscreen'){
   if(doc.fullscreenElement!==root){
    if(!fromFullscreenButton)return {ok:false,message:'Use the Full Screen button to change fullscreen.'};
    if(!root.requestFullscreen||doc.fullscreenEnabled===false)return {ok:false,message:'This browser does not allow fullscreen here. Try Borderless Window, or open the game in its own tab.'};
    try{
     if(canLockEscape)await root.requestFullscreen();
     else{
      // Browsers implementing the standard Fullscreen keyboard-lock
      // option use their own emergency hold-to-exit gesture. Older
      // implementations ignore unknown options; keep their normal exit.
      try{await root.requestFullscreen({keyboardLock:'browser'});}
      catch(e){if(e?.name!=='NotSupportedError')throw e;await root.requestFullscreen();}
     }
    }catch{return {ok:false,message:'The browser blocked fullscreen. Try Fit browser window, or open the game in its own tab.'};}
    if(doc.fullscreenElement!==root)return {ok:false,cancelled:true,message:'Fullscreen ended.'};
    captureEscape();
   }
   returnTo=prefs.mode;
   prefs={...next,mode:returnTo};
  }else{
   if(doc.fullscreenElement===root){
    if(!fromFullscreenButton)return {ok:false,message:'Use the Full Screen button to change fullscreen.'};
    try{await doc.exitFullscreen();}
    catch{return {ok:false,message:'Use your browser’s fullscreen exit control, then try again.'};}
   }
   prefs=next;returnTo=next.mode;
  }
  layout=next.mode;present();saved();
  return {ok:true,message:layout==='fullscreen'?'Fullscreen enabled. Use the Full Screen button to exit.':'Display settings saved on this browser.'};
 }
 return {
  resize,apply:(values)=>apply(values),
  toggleFullscreen:()=>apply({...prefs,mode:doc.fullscreenElement===root?returnTo:'fullscreen'},true),
  current:()=>({...prefs,mode:layout}),
  normalLayout:()=>returnTo,
  status:()=>box&&[box.width,box.height],
 };
}
