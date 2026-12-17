// Command-mode-only chart. Its reader supplies explored terrain and visible
// contacts; the widget cannot discover entities or terrain on its own.
const N=48;
const tilePaint={water:'#1d475d',road:'#796953',land:'#536846',rock:'#797466',snow:'#a6afb4',unknown:'#182630'};
const within=(n,l,h)=>Math.max(l,Math.min(h,n));
const between=(p,ref)=>Math.max(Math.abs(p.x-ref.x),Math.abs(p.y-ref.y));
export function mountRtsOverview({viewport,read,known,tile,center,movement,zoom,home}){
 const doc=viewport.ownerDocument,root=doc.createElement('section');root.id='rtsOverview';root.hidden=true;
 root.setAttribute('aria-label','Tactical map');
 const head=doc.createElement('header'),name=doc.createElement('strong');name.textContent='Tactical map';
 const toggle=doc.createElement('button');toggle.type='button';toggle.textContent='–';toggle.setAttribute('aria-label','Minimize tactical map');
 head.append(name,toggle);
 const body=doc.createElement('div');body.id='rtsOverviewBody';
 const canvas=doc.createElement('canvas');canvas.width=192;canvas.height=192;canvas.tabIndex=0;
 canvas.title='Gold: selected troops. Green: war party. Red: visible hostiles. Blue: you.';
 canvas.setAttribute('aria-label','Explored terrain. Click or drag to center the camera. Right-click to order movement.');
 const foot=doc.createElement('footer');
 for(const [label,tip,fn] of [['Leader','Center on the war party leader',home],['−','Zoom out',()=>zoom(-1)],['+','Zoom in',()=>zoom(1)]]){
  const b=doc.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',tip);b.title=tip;b.addEventListener('click',fn);foot.append(b);
 }
 const marks=doc.createElement('footer');marks.className='rts-overview-bookmarks';marks.setAttribute('aria-label','Camera bookmarks');
 const bookmarkButtons=[];
 let bookmarkScope='',bookmarks=[],replaceView=false;
 const saveView=doc.createElement('button');saveView.type='button';saveView.textContent='Set';saveView.title='Set a camera bookmark';saveView.setAttribute('aria-label','Set a camera bookmark');
 const syncBookmarks=()=>{
  saveView.setAttribute('aria-pressed',String(replaceView));
  bookmarkButtons.forEach((b,i)=>{
   const text=(replaceView||!bookmarks[i]?'Save':'Recall')+' camera bookmark '+(i+1);
   b.setAttribute('aria-label',text);b.title=text+(bookmarks[i]&&!replaceView?' (Shift-click to replace)':'');b.classList.toggle('has-view',!!bookmarks[i]);
  });
 };
 function openBookmarks(scope){
  if(bookmarkScope===scope)return;
  bookmarkScope=scope;replaceView=false;
  try{bookmarks=JSON.parse(doc.defaultView.sessionStorage.getItem('nan-rts-views:'+scope))??[];}catch{bookmarks=[];}
  if(!Array.isArray(bookmarks))bookmarks=[];syncBookmarks();
 }
 for(let i=0;i<3;i++){
  const b=doc.createElement('button');b.type='button';b.textContent=String(i+1);b.dataset.cameraBookmark=String(i+1);
  b.addEventListener('click',e=>{
   const q=read();if(!q)return;openBookmarks(q.scope);
   if(e.shiftKey||replaceView||!bookmarks[i]){
    bookmarks[i]={x:q.bounds.x,y:q.bounds.y};
    try{doc.defaultView.sessionStorage.setItem('nan-rts-views:'+q.scope,JSON.stringify(bookmarks));}catch{}
   }else center(bookmarks[i]);
   replaceView=false;syncBookmarks();
  });
  marks.append(b);bookmarkButtons.push(b);
 }
 saveView.addEventListener('click',()=>{replaceView=!replaceView;syncBookmarks();});marks.append(saveView);syncBookmarks();
 const edge=doc.createElement('button');edge.type='button';edge.className='rts-edge-toggle';edge.setAttribute('aria-label','Edge scrolling');
 let edgeEnabled=false;try{edgeEnabled=doc.defaultView.localStorage.getItem('nan-rts-edge-scroll')==='1';}catch{}
 const showEdge=()=>{edge.textContent='Edge scroll: '+(edgeEnabled?'On':'Off');edge.setAttribute('aria-pressed',String(edgeEnabled));};
 edge.addEventListener('click',()=>{edgeEnabled=!edgeEnabled;showEdge();try{doc.defaultView.localStorage.setItem('nan-rts-edge-scroll',edgeEnabled?'1':'0');}catch{}});showEdge();
 body.append(canvas,foot,marks,edge);root.append(head,body);viewport.append(root);
 const map=canvas.getContext('2d'),under=doc.createElement('canvas');under.width=N;under.height=N;
 const ground=under.getContext('2d',{alpha:false});
 let on=false,collapsed=false,stamp='',field=null,row=0,column=0,pointer=null,tap=null,pendingTap=null,lastDraw=0,lastRev='',recheckAt=0,frame=null,lastRead=0;
 const show=(enabled)=>{
  if(on===enabled)return;on=enabled;root.hidden=!on;
  pointer=null;tap=null;clearTimeout(pendingTap);pendingTap=null;lastDraw=0;frame=null;lastRead=0;
  if(on){stamp='';row=0;column=0;lastRev='';recheckAt=0;}
 };
 const fold=()=>{
  collapsed=!collapsed;body.hidden=collapsed;toggle.textContent=collapsed?'+':'–';
  toggle.setAttribute('aria-label',collapsed?'Expand tactical map':'Minimize tactical map');
  toggle.setAttribute('aria-expanded',String(!collapsed));
  toggle.setAttribute('aria-controls',body.id);lastDraw=0;
 };
 toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-controls',body.id);toggle.addEventListener('click',fold);
 function index(q){return {x:(q.x-field.x)/field.span,y:(q.y-field.y)/field.span};}
 function project(q){
  const p=index(q);return {x:p.x*canvas.width,y:p.y*canvas.height};
 }
 function worldPoint(e){
  if(!field)return null;const q=canvas.getBoundingClientRect();
  return {x:field.x+within((e.clientX-q.left)/q.width,0,1)*field.span,y:field.y+within((e.clientY-q.top)/q.height,0,1)*field.span};
 }
 function change(e,order){
  const point=worldPoint(e);
  if(!point)return;
  if(order)movement(point,{queue:!!e.shiftKey});
  else if(known(point))center(point);
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!on||collapsed||![0,2].includes(e.button))return;
  e.preventDefault();canvas.focus({preventScroll:true});
  pointer={id:e.pointerId,button:e.button,touch:e.pointerType==='touch',x:e.clientX,y:e.clientY,travel:false};
  try{canvas.setPointerCapture(e.pointerId);}catch{}
  if(!pointer.touch&&e.button===0)change(e,false);
 });
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerId!==pointer?.id||pointer.button!==0)return;
  if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>5){
   pointer.travel=true;tap=null;clearTimeout(pendingTap);pendingTap=null;
  }
  if(!pointer.travel)return;
  change(e,false);
 });
 canvas.addEventListener('pointerup',e=>{
  if(e.pointerId!==pointer?.id)return;
  e.preventDefault();
  const p=pointer;pointer=null;
  if(p.button===2){change(e,true);return;}
  if(!p.touch||p.travel)return;
  const at={clientX:e.clientX,clientY:e.clientY,shiftKey:e.shiftKey};
  const now=performance.now(),previous=tap;clearTimeout(pendingTap);pendingTap=null;tap=null;
  if(previous&&now-previous.at<290&&Math.hypot(previous.x-e.clientX,previous.y-e.clientY)<22){change(at,true);return;}
  tap={at:now,x:e.clientX,y:e.clientY};pendingTap=setTimeout(()=>{if(on)change(at,false);tap=null;pendingTap=null;},295);
 });
 for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(pointer?.id===e.pointerId)pointer=null;});
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.sign(-e.deltaY));},{passive:false});
 canvas.addEventListener('keydown',e=>{
  if(!['+','-','=','Home'].includes(e.key))return;e.preventDefault();e.stopPropagation();
  if(e.key==='Home')home();else zoom(e.key==='-'?-1:1);
 });
 function point(q,ink,r=3,shape='dot'){
  if(between(q,{x:field.x+field.span/2,y:field.y+field.span/2})>field.span*.505)return;
  const {x,y}=project(q);map.fillStyle=ink;map.strokeStyle='#142229';map.lineWidth=1.2;map.beginPath();
  if(shape==='diamond'){map.moveTo(x,y-r);map.lineTo(x+r,y);map.lineTo(x,y+r);map.lineTo(x-r,y);map.closePath();}
  else if(shape==='site')map.rect(x-r,y-r,2*r,2*r);
  else map.arc(x,y,r,0,2*Math.PI);
  map.fill();map.stroke();
 }
 function draw(now){
  if(!on||collapsed)return;
  if(!frame||now-lastRead>=82){frame=read();lastRead=now;}
  const q=frame;if(!q||!q.leader)return;openBookmarks(q.scope);
  // Origin is anchored to the stationary character, not to every map click.
  // Shade the chart a small row at a time on a new viewport or fog revision.
  const span=Math.min(192,Math.max(64,Math.ceil(Math.max(q.bounds.width,q.bounds.height)*1.62/16)*16));
  const origin={x:Math.floor(q.leader.x/4)*4-span/2,y:Math.floor(q.leader.y/4)*4-span/2,span};
  const next=[q.scope,origin.x,origin.y,span].join('/');
  if(next!==stamp){
   stamp=next;field=origin;lastRev=q.revision;row=0;column=0;ground.fillStyle=tilePaint.unknown;ground.fillRect(0,0,N,N);
  }else if(row>=N&&(lastRev!==q.revision||now>recheckAt)){
   row=0;column=0;lastRev=q.revision;
  }
  if(row<N){
   const unit=field.span/N,first=row,started=performance.now();
   for(let budget=48;row<N&&budget>0;budget--){
    const at={x:field.x+(column+.5)*unit,y:field.y+(row+.5)*unit};
    ground.fillStyle=known(at)?tilePaint[tile(at)]??tilePaint.land:tilePaint.unknown;
    ground.fillRect(column,row,1,1);
    if(++column===N){row++;column=0;}
    if(budget%8===0&&performance.now()-started>1.6)break;
   }
   if(first<N&&row===N)recheckAt=now+2700;
  }
  if(now-lastDraw<83)return;lastDraw=now;
  map.imageSmoothingEnabled=false;map.drawImage(under,0,0,canvas.width,canvas.height);
  const left=project({x:q.bounds.x-q.bounds.width*.5,y:q.bounds.y-q.bounds.height*.5});
  const right=project({x:q.bounds.x+q.bounds.width*.5,y:q.bounds.y+q.bounds.height*.5});
  map.strokeStyle='#f0d89d';map.lineWidth=1;map.strokeRect(left.x,left.y,right.x-left.x,right.y-left.y);
  for(const u of q.sites??[])point(u,u.hostile?'#b86c5c':'#e3bb71',3,'site');
  for(const o of q.contacts??[])point(o,'#ed8074',2.2);
  for(const o of q.troops??[])point(o,o.selected?'#ffe19c':'#7dd7b0',o.selected?3.0:2.4,o.captain?'diamond':'dot');
  point(q.leader,'#a9dcff',4,'diamond');
 }
 return {show,draw,edgeScroll:()=>edgeEnabled};
}
