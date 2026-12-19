// Input and presentation for orders; the realm still validates and executes them.
const commandPan={left:['ArrowLeft','KeyA'],right:['ArrowRight','KeyD'],up:['ArrowUp','KeyW'],down:['ArrowDown','KeyS']};
const panCodes=new Set(Object.values(commandPan).flat());
const numberKeys='1234567890', validId=id=>typeof id==='string'&&id.length>0&&id.length<=180;
const finitePoint=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const unique=ids=>[...new Set(ids.filter(validId))].slice(0,192);
const metric=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const normalize=(a,b)=>{const x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y);return d>.035?{faceX:x/d,faceY:y/d}:{};};
const allies=o=>(o?.disposition??o?.kind)==='ally';
const hostile=o=>['hostile','structure','enemy'].includes(o?.disposition??o?.kind);
const roleName=o=>o?.kind??o?.type??'infantry';
function button(doc,label,click,tip){
 const el=doc.createElement('button');el.type='button';el.textContent=label;
 if(tip)el.title=tip;
 el.addEventListener('click',click);return el;
}
function titled(doc,tag,cls,aria){
 const x=doc.createElement(tag);x.className=cls;
 if(aria)x.setAttribute('aria-label',aria);
 return x;
}
function elementGroup(doc,cls,label){
 const x=titled(doc,'div',cls,label);x.setAttribute('role','group');return x;
}
export function installRtsCommand({canvas,hotbar,viewport,read,actors,dispatch,project,unproject,camera,leave,
 targets=()=>[],scope=()=>null,leader=()=>null,worldPosition=()=>null,edgeScroll=()=>false,talk=()=>{},advisor=()=>{},closeOverlay=()=>false,guardPick=()=>false,cancelGuardPick=()=>false}){
 const doc=canvas.ownerDocument,win=doc.defaultView;
 const root=doc.createElement('section');root.id='rtsCommand';root.hidden=true;
 root.setAttribute('aria-label','Command mode map controls');hotbar.after(root);
 const head=elementGroup(doc,'rts-head','Selection and camera');
 const tools=elementGroup(doc,'rts-actions rts-select-tools','Selection shortcuts');
 const summary=titled(doc,'span','rts-selection'),message=titled(doc,'span','rts-message');
 message.setAttribute('role','status');
 const exit=button(doc,'Exit',leave,'Return to your character (Esc)');exit.setAttribute('aria-label','Exit Command mode');
 const voice=button(doc,'Talk',talk,'Speak an order (Enter)');
 const officer=button(doc,'War advisor',advisor,'Open the War advisor’s order list');
 const clear=button(doc,'Clear',()=>set([]),'Clear the selected troops');
 const face=button(doc,'Set facing',()=>{faceTouch=!faceTouch;armed=null;update();},'Drag from the destination toward the desired facing.');
 face.className='rts-touch-control';
 const queueToggle=button(doc,'Queue',()=>{touchQueue=!touchQueue;update();},'Append touch orders until you turn Queue off.');
 queueToggle.className='rts-touch-control';
 const toolAll=button(doc,'All troops',selectArmy,'Select all available troops (Ctrl+A)');
 const toolIdle=button(doc,'Next idle',selectIdle,'Select the next idle troop and center the camera (I)');
 const toolSame=button(doc,'Same type',selectSameType,'Select all visible troops matching the current types.');
 const toolType=button(doc,'Next type',()=>cycleTypes(1),'Cycle the unit types in the current selection (Tab)');
 const toolCenter=button(doc,'Center',()=>centerIds(selectedIds()),'Center the camera on selected troops (C or End)');
 const toolHome=button(doc,'Leader',centerLeader,'Center the camera on your character (Home)');
 tools.append(toolAll,toolIdle,toolSame,toolType,toolCenter,toolHome);
 const numbers=elementGroup(doc,'rts-group-numbers','Control groups 1 through 0');
 const groupDetails=doc.createElement('details');groupDetails.className='rts-control-groups';
 const groupLabel=doc.createElement('summary');groupLabel.textContent='Map tools and groups';groupDetails.open=false;
 const groupSet=button(doc,'Save group',()=>groupMode('set'),'Then tap a number to replace that control group.');
 const groupAdd=button(doc,'Add to group',()=>groupMode('add'),'Then tap a number to append the selected troops.');
 const groupButtons=[...numberKeys].map(digit=>{
  const el=button(doc,digit,e=>groupInput(digit,e.ctrlKey?(e.shiftKey?'add':'set'):groupPending??(e.shiftKey?'recallAdd':'recall')));
  el.dataset.rtsGroup=digit;return el;
 });
 numbers.append(groupSet,groupAdd,...groupButtons);groupDetails.append(groupLabel,tools,numbers);
 head.append(summary,voice,officer,clear,face,queueToggle,exit);root.append(head,groupDetails,message);
 const selection=new Set(),touches=new Map(),keys=new Set();
 let active=false,press=null,lastTap=null,tapTimer=null,pinch=null,preview=null,faceTouch=false,touchQueue=false;
 let serial=0,life=0,tail=Promise.resolve(),armed=null,lastPrimary=null,idleAfter=null,cycle=null;
 let memoryScope=null,saved={},groupPending=null,lastRecall=null,edgePointer=null,lastFeedback=null,lastDirect=false;
 const list=()=>read()?.units??[],available=()=>list().filter(q=>q.selectable!==false);
 const visible=(ids=null)=>actors(ids).filter(q=>q.selectable!==false&&finitePoint(q.p));
 const aimTargets=()=>targets().filter(q=>finitePoint(q.p)&&(allies(q)||hostile(q)));
 function cancelTap(){clearTimeout(tapTimer);tapTimer=null;lastTap=null;}
 function clearGesture(){
  press=null;pinch=null;touches.clear();keys.clear();cancelTap();lastPrimary=null;edgePointer=null;
 }
 function set(ids,{keepCycle=false}={}){
  if(!keepCycle)cycle=null;
  selection.clear();
  for(const id of ids)selection.add(id);
  update();
 }
 function pick(p,rows=visible()){
  let found=null,score=Infinity;
  for(const q of rows){
   const d=metric(p,q.p),radius=Math.max(9,Math.min(24,q.radius??12));
   if(d<=radius&&d<score){found=q;score=d;}
  }
  return found;
 }
 function setMsg(text){message.textContent=text??'';}
 function cleanSelection(){
  const live=new Set(available().map(x=>x.id));
  for(const id of selection)if(!live.has(id))selection.delete(id);
 }
 function selectedIds(){cleanSelection();return [...selection];}
 function centerLeader(){
  const p=leader();if(finitePoint(p))camera.center?.(p);
 }
 function centerIds(ids){
  const near=visible();
  const points=ids.map(id=>worldPosition(id)??(()=>{const row=near.find(q=>q.id===id);return row&&unproject(row.p);})()).filter(finitePoint);
  if(!points.length)return;
  camera.center?.({x:points.reduce((sum,p)=>sum+p.x,0)/points.length,y:points.reduce((sum,p)=>sum+p.y,0)/points.length});
 }
 function selectSameType(){
  const ids=new Set(selectedIds()),types=new Set(available().filter(q=>ids.has(q.id)).map(roleName));
  if(!types.size)return;
  const matches=visible().filter(q=>types.has(roleName(q))).map(q=>q.id);
  set(matches);setMsg(matches.length?'Selected matching troops in view.':'There are no matching troops in view.');
 }
 function selectArmy(){set(available().map(q=>q.id));setMsg(selection.size?'All available troops selected.':'There are no available troops.');}
 function isIdle(q){return q.idle??(!q.queue?.length&&q.order==='hold'&&(!q.activeOrder||q.activeOrder.op==='hold'));}
 function selectIdle(){
  const idle=available().filter(isIdle).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
  if(!idle.length){setMsg('There are no idle troops.');return;}
  const at=idle.findIndex(u=>u.id===idleAfter),q=idle[(at+1)%idle.length];
  idleAfter=q.id;set([q.id]);centerIds([q.id]);
 }
 function cycleTypes(step){
  if(!cycle){const current=new Set(selectedIds()),rows=available().filter(q=>current.has(q.id));
   const types=[...new Set(rows.map(roleName))];
   if(types.length<2)return false;
   cycle={choices:types.map(k=>({kind:k,ids:rows.filter(q=>roleName(q)===k).map(q=>q.id)})),at:step>0?-1:0};
  }
  const alive=new Set(available().map(q=>q.id));
  cycle.choices=cycle.choices.map(row=>({...row,ids:row.ids.filter(id=>alive.has(id))})).filter(row=>row.ids.length);
  if(!cycle.choices.length){cycle=null;return false;}
  cycle.at=(cycle.at+step+cycle.choices.length)%cycle.choices.length;
  const q=cycle.choices[cycle.at];set(q.ids,{keepCycle:true});
  setMsg('Selected type: '+q.kind+'.');return true;
 }
 function groupKey(value){return value===null?null:'nan-rts-groups-v1:'+value;}
 function loadGroups(){
  const key=scope();
  memoryScope=typeof key==='string'&&key.length>0&&key.length<=250?key:null;
  saved={};
  if(!memoryScope)return;
  try{
   const parsed=JSON.parse(win.localStorage.getItem(groupKey(memoryScope))??'{}');
   for(const digit of numberKeys)if(Array.isArray(parsed?.[digit]))saved[digit]=unique(parsed[digit]);
  }catch{}
 }
 function saveGroups(){if(memoryScope)try{win.localStorage.setItem(groupKey(memoryScope),JSON.stringify(saved));}catch{}}
 function groupMode(mode){
  cancelTap();
  groupPending=groupPending===mode?null:mode;
  if(groupPending){groupDetails.open=true;setMsg(mode==='set'?'Choose a number to replace that control group.':'Choose a number to add the selected troops.');}
  update();
 }
 function groupInput(digit,mode='recall'){
  cancelTap();groupPending=null;
  const ids=selectedIds();
  if(mode==='add'||mode==='set'){
   if(!ids.length){setMsg('Select troops before saving a group.');update();return;}
   saved[digit]=unique(mode==='add'?[...(saved[digit]??[]),...ids]:ids);
   saveGroups();lastRecall=null;setMsg('Control group '+digit+': '+saved[digit].length+' troop'+(saved[digit].length===1?'':'s')+'.');update();return;
  }
  const alive=new Set(available().map(q=>q.id)),recall=(saved[digit]??[]).filter(id=>alive.has(id));
  if(!recall.length){lastRecall=null;setMsg('Control group '+digit+' has no available troops.');update();return;}
  set(mode==='recallAdd'?[...ids,...recall]:recall);
  const now=performance.now();
  if(mode==='recall'&&lastRecall?.digit===digit&&now-lastRecall.at<=420){centerIds(recall);lastRecall=null;}
  else lastRecall={digit,at:now};
  setMsg('Control group '+digit+' selected.');
 }
 function markPressed(el,on){const next=String(!!on);if(el.getAttribute('aria-pressed')!==next)el.setAttribute('aria-pressed',next);}
 function update(){
  if(!active)return;
  const data=read(),state=data?.speech,direct=!!data?.shoutOnly;
  const labelVoice=direct?'Shout':'Talk';
  if(voice.textContent!==labelVoice)voice.textContent=labelVoice;
  if(officer.hidden===!!data?.advisor)officer.hidden=!data?.advisor;
  if(direct!==lastDirect){
   lastDirect=direct;
   if(direct)setMsg('The War Advisor has fallen. Shout your order to troops in earshot.');
  }
  if((state?.mapOrder??null)!==armed)armed=state?.mapOrder??null;
  const feedback=state?.feedback??null;
  if(feedback!==lastFeedback&&feedback)setMsg(feedback);
  lastFeedback=feedback;
  cleanSelection();
  const n=selection.size,one=n===1?list().find(q=>selection.has(q.id)):null;
  const label=one?one.name+(one.captain?' / Captain '+(one.captainNumber??''):''):n?n+' troops selected':'Command mode';
  if(summary.textContent!==label)summary.textContent=label;
  if(root.dataset.selection!==String(n))root.dataset.selection=String(n);
  root.dataset.targeting=armed??(faceTouch?'facing':'');
  clear.disabled=!n;face.disabled=!n;queueToggle.disabled=!n;
  markPressed(face,faceTouch);markPressed(queueToggle,touchQueue);
  toolCenter.disabled=!n;toolSame.disabled=!n;toolType.disabled=!cycle&&new Set(list().filter(x=>selection.has(x.id)).map(roleName)).size<2;
  toolIdle.disabled=!available().some(isIdle);toolAll.disabled=!available().length;
  groupSet.disabled=groupAdd.disabled=!n;markPressed(groupSet,groupPending==='set');markPressed(groupAdd,groupPending==='add');
  const live=new Set(available().map(q=>q.id));
  for(const b of groupButtons){
   const digit=b.dataset.rtsGroup,count=saved[digit]?.length??0;
   const label='Control group '+digit+(count?' ('+count+' troops)':' (empty)');
   if(b.getAttribute('aria-label')!==label)b.setAttribute('aria-label',label);
   const title=label+' · Ctrl+number saves · Ctrl+Shift+number adds troops · Double tap centers';
   if(b.title!==title)b.title=title;
   const members=(saved[digit]??[]).filter(id=>live.has(id));
   markPressed(b,members.length>0&&members.length===n&&members.every(id=>selection.has(id)));
   if(b.dataset.filled!==String(count>0))b.dataset.filled=String(count>0);
  }
 }
 async function order(payload,point=null){
  if(!active)return;
  const seq=++serial,token=life;
  const result=await (tail=tail.catch(()=>{}).then(async()=>{
   if(!active||token!==life)return null;
   try{return await dispatch({action:'rtsCommand',...payload});}
   catch{return {ok:false,message:'The realm could not accept that order.'};}
  }));
  if(!active||token!==life)return;
  if(result?.ok&&point)preview={...point,until:performance.now()+1350};
  if(seq===serial)setMsg(result?.message??(result?.ok?'Order given.':'The realm could not accept that order.'));
  update();
 }
 function orderGround(pos,{queue=false,facing={},kind=null}={}){
  if(!active||!finitePoint(pos))return false;
  const ids=selectedIds();
  const op=armed??kind??'move';
  if(!armed&&!ids.length){setMsg('Select troops first.');return false;}
  if(op==='follow'||op==='attack'||op==='volley'){setMsg(op==='follow'?'Choose a visible ally to follow.':'Choose a visible hostile target.');return false;}
  const chosen=list().filter(o=>ids.includes(o.id));
  const prior=chosen[0]?.facing;
  const indication=!queue&&!armed&&facing.faceX==null&&finitePoint(prior)&&chosen.every(u=>
   finitePoint(u.facing)&&Math.hypot(u.facing.x-prior.x,u.facing.y-prior.y)<.01)?{faceX:prior.x,faceY:prior.y}:facing;
  void order({op:armed?'mark':op,ids,x:pos.x,y:pos.y,...facing,...(queue?{queue:true}:{})},{x:pos.x,y:pos.y,...indication});
  update();return true;
 }
 function cmdAt(a,b=null,{queue=false,explicit=false}={}){
  if(!active)return;
  const ids=selectedIds(),hit=b?null:pick(a),mark=b?null:pick(a,aimTargets()),plan=armed??(b?'move':null);
  if(!explicit&&!plan&&hit&&!ids.length){void order({op:hit.captain?'disband':'promote',id:hit.id});return;}
  if(!explicit&&!plan&&hit?.captain){
   const captains=new Set(list().filter(o=>o.captain).map(o=>o.id));
   const soldiers=ids.filter(id=>!captains.has(id));
   if(soldiers.length){void order({op:'assign',id:hit.id,ids:soldiers});return;}
  }
  if(!armed&&!ids.length){setMsg('Select troops first.');return;}
  const focus=hostile(mark)&&(plan==='attack'||plan==='volley'&&mark.kind==='hostile'),follow=allies(mark)&&(!ids.includes(mark.id)||armed)&&(!plan||plan==='follow');
  const charge=hostile(mark)&&mark.kind!=='structure'&&!plan,breach=mark?.kind==='structure'&&!plan;
  if(focus||follow||charge||breach){
   const op=armed?'mark':charge?'chargeAt':breach?'attack':'follow';
   void order({op,ids,target:mark.id,...(queue?{queue:true}:{})},Number.isFinite(mark.x+mark.y)?{x:mark.x,y:mark.y}:null);
   update();return;
  }
  if(plan==='follow'||plan==='attack'||plan==='volley'){setMsg(plan==='follow'?'Choose a visible ally to follow.':'Choose a visible hostile target.');return;}
  const pos=unproject(a),end=b&&unproject(b);
  if(!finitePoint(pos))return;
  const facing=finitePoint(end)?normalize(pos,end):{};
  orderGround(pos,{queue,facing,kind:b?'move':null});
 }
 function pickClick(pt,{add=false,touch=false,sameType=false}={}){
  const q=pick(pt);
  if(!q){lastPrimary=null;if(!add&&!touch)set([]);return;}
  const now=performance.now(),double=!touch&&lastPrimary?.id===q.id&&now-lastPrimary.at<=290;
  lastPrimary={id:q.id,at:now};
  if(sameType||double){
   const ids=visible().filter(p=>roleName(p)===roleName(q)).map(p=>p.id);
   set(add?[...selection,...ids]:ids);lastPrimary=null;return;
  }
  if(add){const ids=[...selection];set(selection.has(q.id)?ids.filter(x=>x!==q.id):[...ids,q.id]);return;}
  set([q.id]);
 }
 function pickBox(a,b,add){
  lastPrimary=null;
  const inBox=visible().filter(q=>q.p.x>=Math.min(a.x,b.x)&&q.p.x<=Math.max(a.x,b.x)&&q.p.y>=Math.min(a.y,b.y)&&q.p.y<=Math.max(a.y,b.y)).map(q=>q.id);
  set(add?[...selection,...inBox]:inBox);
 }
 function viewPoint(e){
  const q=canvas.getBoundingClientRect();
  return {x:e.clientX-q.left,y:e.clientY-q.top};
 }
 function contact(){const a=[...touches.values()];return {x:(a[0].x+a[1].x)*.5,y:(a[0].y+a[1].y)*.5,gap:Math.max(1,metric(a[0],a[1]))};}
 function down(e){
  if(!active||![0,1,2].includes(e.button))return;
  if(guardPick(e))return;
  e.preventDefault();e.stopImmediatePropagation();canvas.focus({preventScroll:true});
  const p=viewPoint(e),touch=e.pointerType==='touch';
  try{canvas.setPointerCapture(e.pointerId);}catch{}
  if(touch){
   touches.set(e.pointerId,p);
   if(touches.size>1){cancelTap();press=null;pinch=contact();return;}
  }
  const kind=e.button===1?'pan':e.button===2||touch&&faceTouch?'order':armed?'target':'select';
  press={p,to:p,id:e.pointerId,touch,kind,add:e.shiftKey,sameType:e.ctrlKey||e.metaKey,moved:false};
 }
 function move(e){
  if(!active)return;
  e.stopImmediatePropagation();
  const p=viewPoint(e);edgePointer=e.pointerType==='touch'?null:p;
  if(touches.has(e.pointerId))touches.set(e.pointerId,p);
  if(pinch&&touches.size>1){
   const end=contact();camera.pan(end.x-pinch.x,end.y-pinch.y);camera.zoom(Math.log(end.gap/pinch.gap));pinch=end;return;
  }
  if(press?.id!==e.pointerId)return;
  if(press.kind==='pan')camera.pan(p.x-press.to.x,p.y-press.to.y);
  press.to=p;press.moved||=metric(press.p,p)>(press.touch?10:5);
 }
 function up(e){
  if(!active)return;
  e.preventDefault();e.stopImmediatePropagation();
  touches.delete(e.pointerId);
  if(pinch){if(!touches.size)pinch=null;return;}
  if(!press||press.id!==e.pointerId)return;
  const a=press,p=viewPoint(e);press=null;
  if(e.type!=='pointerup'||a.kind==='pan')return;
  if(a.kind==='order'||a.kind==='target'){
   if(a.kind==='target'&&a.moved){setMsg('Click the target to give this order.');return;}
   cmdAt(a.moved?a.p:p,a.moved?p:null,{queue:!!(a.add||e.shiftKey||a.touch&&touchQueue),explicit:a.kind==='target'});
   if(a.touch){faceTouch=false;update();}return;
  }
  if(a.moved){cancelTap();pickBox(a.p,p,a.add);return;}
  if(!a.touch){pickClick(p,a);return;}
  const before=lastTap;cancelTap();
  if(before&&performance.now()-before.at<=290&&metric(before.p,p)<=28){cmdAt(p,null,{queue:touchQueue});return;}
  lastTap={p,at:performance.now()};
  tapTimer=win.setTimeout(()=>{const tap=lastTap;cancelTap();if(active&&tap)pickClick(tap.p,{touch:true});},305);
 }
 for(const [type,fn] of [['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['lostpointercapture',up]])
  canvas.addEventListener(type,fn,{capture:true,passive:false});
 for(const type of ['mousedown','mouseup','contextmenu','auxclick','dblclick'])canvas.addEventListener(type,e=>{
  if(active){e.preventDefault();e.stopImmediatePropagation();}
 },true);
 canvas.addEventListener('pointerleave',()=>{edgePointer=null;});
 win.addEventListener('blur',clearGesture);
 win.addEventListener('keyup',e=>keys.delete(e.code));
 function handleKey(e){
  if(!active)return false;
  if(e.code==='Escape'||e.key==='Escape'){if(!e.repeat&&!closeOverlay()&&!cancelGuardPick())leave();e.preventDefault();return true;}
  if(!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&e.key==='Enter'&&e.target===canvas){e.preventDefault();talk();return true;}
  if(e.target?.closest?.('input,select,textarea,[contenteditable=true]'))return true;
  const mod=e.ctrlKey||e.metaKey,digit=/^Digit\d$/.test(e.code)?e.code.at(-1):null;
  if(digit&&!e.altKey){
   e.preventDefault();
   if(!e.repeat){
    if(mod)groupInput(digit,e.shiftKey?'add':'set');
    else if(!e.shiftKey)groupInput(digit,groupPending??'recall');
   }
   return true;
  }
  if(mod&&!e.altKey&&e.code==='KeyA'){e.preventDefault();if(!e.repeat)selectArmy();return true;}
  if(!mod&&!e.altKey&&e.code==='Tab'&&!e.target?.closest?.('#rtsCommand button,#rtsCommand summary')){
   if(!e.repeat&&cycleTypes(e.shiftKey?-1:1)){e.preventDefault();return true;}
   return false;
  }
  if(!mod&&!e.altKey&&panCodes.has(e.code)){
   e.preventDefault();keys.add(e.code);return true;
  }
  if(!mod&&!e.altKey&&!e.shiftKey){
   const action=e.code==='KeyI'?selectIdle:e.code==='Home'?centerLeader:
    e.code==='End'||e.code==='KeyC'?()=>centerIds(selectedIds()):null;
   if(action){e.preventDefault();if(!e.repeat)action();return true;}
  }
  return !e.target?.closest?.('#rtsCommand button,#rtsCommand summary');
 }
 function queuedPaths(ctx,rows,screenRows){
  const shown=new Set(),positions=new Map(screenRows.map(q=>[q.id,q.p]));
  for(const row of rows){
   if(!selection.has(row.id)||!row.queue?.length)continue;
   const points=[row.activeOrder,...row.queue].filter(finitePoint).slice(0,12);
   if(!points.length)continue;
   const signature=points.map(p=>Math.round(p.x*2)+','+Math.round(p.y*2)).join('/');
   if(shown.has(signature))continue;shown.add(signature);
   if(shown.size>18)break;
   const css=points.map(project).filter(finitePoint);
   if(!css.length)continue;
   ctx.strokeStyle='#e8c575bc';ctx.lineWidth=1.15;ctx.setLineDash([4,5]);ctx.beginPath();
   const rowAt=positions.get(row.id);
   const start=finitePoint(rowAt)?rowAt:css[0];
   ctx.moveTo(start.x,start.y);for(const p of css)ctx.lineTo(p.x,p.y);ctx.stroke();ctx.setLineDash([]);
   for(const p of css){ctx.fillStyle='#182229';ctx.beginPath();ctx.arc(p.x,p.y,3.5,0,Math.PI*2);ctx.fill();ctx.stroke();}
  }
 }
 function render(ctx,cam,now,dt){
  if(!active)return;
  const check=direction=>Number(commandPan[direction].some(code=>keys.has(code)));
  let x=check('left')-check('right'),y=check('up')-check('down');
  const view=canvas.getBoundingClientRect();
  if(!x&&!y&&!press&&!pinch&&edgePointer&&edgeScroll()&&!doc.hidden){
   const pad=21,edge=(p,size)=>p<0||p>size?0:p<pad?1-p/pad:p>size-pad?-(1-(size-p)/pad):0;
   x=edge(edgePointer.x,view.width);y=edge(edgePointer.y,view.height);
  }
  if(x||y)camera.pan(x*365*dt,y*365*dt);
  const sx=cam.w/Math.max(1,view.width),sy=cam.h/Math.max(1,view.height);
  // Picking still reads all visible units on demand. At rest no selection
  // overlay needs world queries, minimap/render cadence does not change that.
  // The highlight and path origins only use selected units. The picking
  // and drag-selection paths still query the complete visible roster.
  const screenRows=selection.size?visible(selection):[];
  ctx.save();ctx.scale(sx,sy);ctx.lineWidth=1.5;
  if(selection.size)queuedPaths(ctx,list(),screenRows);
  for(const q of screenRows){
   if(!selection.has(q.id))continue;
   ctx.strokeStyle='#a8f8bc';ctx.fillStyle='#9bf6b132';ctx.beginPath();ctx.arc(q.p.x,q.p.y,q.radius??9,0,Math.PI*2);ctx.fill();ctx.stroke();
  }
  if(press?.moved&&press.kind==='select'){
   const {p,to}=press;ctx.fillStyle='#9bf6b12b';ctx.strokeStyle='#b4f7c5';ctx.fillRect(p.x,p.y,to.x-p.x,to.y-p.y);ctx.strokeRect(p.x,p.y,to.x-p.x,to.y-p.y);
  }
  function arrow(a,b){
   const phi=Math.atan2(b.y-a.y,b.x-a.x);ctx.strokeStyle='#f7dd9c';ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
   for(const s of [-1,1]){ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-8*Math.cos(phi+s*.52),b.y-8*Math.sin(phi+s*.52));}ctx.stroke();
  }
  if(press?.moved&&press.kind==='order')arrow(press.p,press.to);
  if(preview?.until>now){
   const a=project(preview);ctx.strokeStyle='#f7dd9c';ctx.beginPath();ctx.arc(a.x,a.y,7,0,Math.PI*2);ctx.stroke();
   if(preview.faceX!=null)arrow(a,project({x:preview.x+preview.faceX*1.7,y:preview.y+preview.faceY*1.7}));
  }
  ctx.restore();
 }
 function show(on){
  if(active===on)return;
  active=on;serial++;life++;root.hidden=!on;viewport.classList.toggle('rts-commanding',on);
  clearGesture();preview=null;faceTouch=false;touchQueue=false;selection.clear();armed=null;groupPending=null;lastRecall=null;cycle=null;idleAfter=null;
  if(on){
   if(scope()!==memoryScope)loadGroups();
   lastFeedback=null;setMsg('Right-click ground to move without turning. Right-drag sets facing. Right-click a hostile unit to charge. Shift queues. Use Talk or your War advisor for spoken orders.');
   update();
  }
 }
 return {show,update,handleKey,render,selectedIds,orderGround,get active(){return active;}};
}
