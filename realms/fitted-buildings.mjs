import {architectureBounds,architectureOutline,architectureStyle,architectureWindows} from './architecture.mjs';
import {ROOM_HEIGHT} from './terrain3d.mjs';

const mix=(a,b,t)=>a+(b-a)*t;
function shade(ink,amount){
 const rgb=parseInt(ink.slice(1),16);
 return '#'+[16,8,0].map(shift=>{
  const value=(rgb>>shift)&255;
  return Math.round(amount<0?value*(1+amount):mix(value,255,amount)).toString(16).padStart(2,'0');
 }).join('');
}
export const fittedAngle=b=>Number.isFinite(b.angle)?b.angle:(b.facing??0)*Math.PI/2;
function painter(mesh,b,base,angle=fittedAngle(b)){
 const c=Math.cos(angle),s=Math.sin(angle);
 const at=([u,v,z])=>[b.x+c*u-s*v,b.y+s*u+c*v,base+z];
 return {
  tri:(p,q,r,ink)=>mesh.tri(at(p),at(q),at(r),ink),
  quad:(p,q,r,t,ink)=>mesh.quad(at(p),at(q),at(r),at(t),ink),
  box:(u,v,z,w,d,t,ink,yaw=0)=>{if(w>0&&d>0&&t>0)mesh.box(...at([u,v,z]),w,d,t,ink,angle+yaw);},
 };
}

export function fittedBuildingPlan(b){
 const room=architectureBounds(b),poly=architectureOutline(b);
 // The first edge is the positive U facade in both movement and placement.
 const half=Math.min(room.gap,Math.max(.015,(poly[1][1]-poly[0][1])*.5-.023));
 return {room,poly,door:{u:room.w,half,bottom:0,top:1.46},windows:architectureWindows(b)};
}

function edge(brush,a,b,z,height,width,ink,inset=0){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
 if(len<=.001||height<=.001)return;
 brush.box((a[0]+b[0])*.5-dy/len*inset,(a[1]+b[1])*.5+dx/len*inset,z,
           len,width,height,ink,Math.atan2(dy,dx));
}
function edges(poly,fn){
 for(let i=0;i<poly.length;i++)fn(poly[i],poly[(i+1)%poly.length],i);
}
function clip(poly,axis,limit,sign){
 const result=[];
 edges(poly,(a,b)=>{
  const da=(a[axis]-limit)*sign,db=(b[axis]-limit)*sign;
  if(da>=0)result.push(a);
  if((da>=0)!==(db>=0)){
   const t=da/(da-db);
   result.push([mix(a[0],b[0],t),mix(a[1],b[1],t)]);
  }
 });
 return result;
}
export function fittedFloorPolygons(b,tier,plan){
 const outline=architectureOutline(b);
 const flight=plan?.ramps?.find(q=>q.lower+1===tier);
 if(!flight)return [outline];
 const minU=Math.min(flight.from,flight.to),maxU=Math.max(flight.from,flight.to);
 const minV=flight.v-flight.half,maxV=flight.v+flight.half;
 const middle=clip(clip(outline,0,minU,1),0,maxU,-1);
 return [clip(outline,0,minU,-1),clip(outline,0,maxU,1),clip(middle,1,minV,-1),
         clip(middle,1,maxV,1)].filter(p=>p.length>=3);
}
function flat(brush,poly,z,ink){
 for(let i=1;i+1<poly.length;i++){
  const [a,b,c]=[poly[0],poly[i],poly[i+1]];
  if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))>1e-9)brush.tri([...a,z],[...b,z],[...c,z],ink);
 }
}
export function addFittedFloor(mesh,b,base,level,plan,ink){
 const br=painter(mesh,b,base),{w}=architectureBounds(b);
 const count=Math.max(4,Math.round(w*2/.26)),width=w*2/count;
 for(const polygon of fittedFloorPolygons(b,level,plan)){
  for(let i=0;i<count;i++){
   const x=-w+i*width,plank=clip(clip(polygon,0,x,1),0,x+width,-1);
   const accent=['bank','university','school','tavern'].includes(b.type);
   const z=level*ROOM_HEIGHT;
   flat(br,plank,z,shade(ink,((i*7)%5-2)*.043));
   // Clip the inlay to the same opening and stair cutout as its parent board.
   if(accent&&(i===1||i===count-2)){
    const band=clip(clip(plank,0,x+width*.36,1),0,x+width*.64,-1);
    if(band.length>=3)flat(br,band,z+.002,'#c39a60');
   }
  }
 }
}

function wallStory(br,layout,level,height,style,cutaway=false,windows=layout.windows){
 const {poly,door}=layout,z=ROOM_HEIGHT*level,wood='#6c4b39',base=.017;
 edges(poly,(a,b,i)=>{
  const back=a[0]<-.01&&b[0]<-.01,top=cutaway&&!back?Math.min(height,.28):height;
  const tint=shade(style.wall,((i+level)%3-1)*.065),thick=.116;
  const build=(p,q,lo,hi,ink=tint)=>edge(br,p,q,z+lo,hi-lo,thick,ink,thick*.50);
  const faceWindow=i!==0&&Math.abs(a[1]-b[1])<.001&&windows.find(q=>Math.abs(q.v-a[1])<.002);
  if(i===0&&level===0){
   const left=[door.u,-door.half],right=[door.u,door.half];
   build(a,left,base,top);build(right,b,base,top);
   build(left,right,door.top,top);
   for(const sign of [-1,1]){
    const v=sign*(door.half+.037);
    br.box(door.u-.024,v,z,.120,.071,Math.min(door.top,top),wood);
   }
   if(top>door.top+.10)br.box(door.u-.015,0,z+door.top,.153,2*door.half+.15,.097,wood);
  }else if(faceWindow&&top>faceWindow.bottom){
   const {from,to,bottom,top:head,v}=faceWindow,lo=[Math.min(a[0],b[0]),v],hi=[Math.max(a[0],b[0]),v];
   const direction=a[0]<b[0]?1:-1;
   const band=(p,q,bottom,cap)=>direction===1?build(p,q,bottom,cap):build(q,p,bottom,cap);
   band(lo,[from,v],base,top);band([to,v],hi,base,top);
   band([from,v],[to,v],base,Math.min(bottom,top));band([from,v],[to,v],head,top);
   if(top>head+.06){
    edge(br,[from,v],[to,v],z+bottom-.043,.043,.14,wood,.026);
    edge(br,[from,v],[to,v],z+head,.052,.14,wood,.026);
    for(const x of [from-.022,to+.022])br.box(x,v,z+bottom,.044,.113,head-bottom,wood);
   }
  }else build(a,b,base,top);
  if(!cutaway&&top>.52){
   const front=i===0&&level===0;
   if(front){
    edge(br,a,[door.u,-door.half],z+.047,.079,.136,wood,.050);
    edge(br,[door.u,door.half],b,z+.047,.079,.136,wood,.050);
   }else edge(br,a,b,z+.047,.079,.136,wood,.050);
   if(top>=1.8)edge(br,a,b,z+top-.116,.105,.131,wood,.047);
  }
 });
}
export function addFittedDoor(mesh,b,base){
 if(!mesh||b.door?.hp===0)return false;
 const {door}=fittedBuildingPlan(b);
 const hinge=door.u+.016,v0=-door.half+.006;
 // A rigid outward rotation around the actual negative-V jamb.
 const theta=b.door?.open?-Math.PI/2:0,c=Math.cos(theta),s=Math.sin(theta);
 const br=painter(mesh,b,base);
 const leaf=(u,v,z,w,d,t,ink)=>br.box(hinge+c*u-s*v,v0+s*u+c*v,z,w,d,t,ink,theta);
 const w=2*door.half-.012;if(w<=.015)return false;
 const height=door.top-.027,panels=Math.max(2,Math.round(w/.161)),ink=b.door?.locked?'#805041':'#925f46';
 leaf(-.022,w*.5,.014,.022,w,height,shade(ink,-.14));
 for(let i=0;i<panels;i++)leaf(0,(i+.5)*w/panels,.014,.060,w/panels-.003,height,
                            shade(ink,i%2?.067:-.040));
 for(const z of [.29,.98])leaf(.035,w*.5,z,.025,w,.064,'#555052');
 const style=architectureStyle(b),seal=style.tiles;
 const trimCount=1+(b.type.length+style.variant)%4;
 for(let j=0;j<trimCount;j++){
  const y=w*(j+1)/(trimCount+1);
  leaf(.038,y,.857,.022,.061,.072,seal);
  leaf(.052,y,.879,.015,.022,.024,'#ceaa67');
 }
 const civic=['bank','school','university','posthouse','market'].includes(b.type);
 const fortified=['jail','armory','barracks','smith','range'].includes(b.type);
 const metal=civic?'#d2ab64':fortified?'#69747a':'#856447';
 for(const z of [.29,.98]){
  leaf(.052,w*.19,z+.008,.021,w*.38,.047,metal);
  for(const y of [.076,.32,.88])leaf(.067,w*y,z+.014,.014,.026,.029,'#d8bb84');
 }
 if(fortified||civic){
  leaf(.036,w*.5,1.15,.021,w*.51,.168,'#3d4146');
  for(const v of [.29,.43,.57,.71])leaf(.054,w*v,1.15,.027,.022,.17,metal);
 }
 leaf(.053,w-.119,.71,.058,.082,.061,'#bea778');
 return true;
}
export function addFittedInteriorWalls(mesh,b,base,level,plan,cutaway,windows){
 const layout=fittedBuildingPlan(b),style=architectureStyle(b,plan);
 wallStory(painter(mesh,b,base),layout,level,1.82,style,cutaway,windows?.length?windows:[]);
}

function footing(br,layout,phase,style,slabHeight){
 const {poly,door}=layout;
 const ink=shade(style.wall,-.23);
 flat(br,poly,slabHeight,ink);
 edges(poly,(a,b,i)=>{
  const stripe=(p,q)=>edge(br,p,q,-.077,phase===25?.19:.077,.136,ink,.068);
  if(i===0){stripe(a,[door.u,-door.half]);stripe([door.u,door.half],b);}
  else stripe(a,b);
 });
}
export function addFittedBuildingBody(mesh,b,base,stories,plan,stage=100){
 const br=painter(mesh,b,base),style=architectureStyle(b,plan),layout=fittedBuildingPlan(b);
 const {room,poly,door}=layout;
 footing(br,layout,stage,style,b.type==='jail'?(stage===25?.10:.041):0);
 if(stage===25){
  for(const [u,v] of poly)br.box(u*.94,v*.94,0,.057,.057,.36,'#ac7b52');
  return;
 }
 const builtStories=stage===50?1:stories;
 for(let level=0;level<builtStories;level++){
  const top=stage===50?1.91:1.96;
  wallStory(br,layout,level,top,style);
  if(level>0)addFittedFloor(mesh,b,base,level,plan,'#8d6c4b');
 }
 if(stage===50&&stories>1){
  addFittedFloor(mesh,b,base,1,plan,'#9c7b56');
  edges(poly,(u,v)=>edge(br,u,v,ROOM_HEIGHT-.106,.106,.12,'#806046',.057));
  for(const [u,v] of poly)br.box(u*.97,v*.97,ROOM_HEIGHT,.084,.084,.61,'#a67851');
 }
 if(stage===75){
  const z=stories*ROOM_HEIGHT,H=style.roof==='crenel'?.24:Math.min(.86,Math.max(.39,room.h*.64));
  if(style.roof==='crenel')flat(br,poly,z,shade(style.wall,-.11));
  for(const u of [-room.w*.72,0,room.w*.72]){
   // Open timber roof trusses use the same eave and bearing elevation as the final roof.
   for(const side of [-1,1]){
    const v=room.h*.95*side;
    br.quad([u-.037,v,z],[u+.037,v,z],[u+.037,0,z+H],[u-.037,0,z+H],'#b2875d');
    br.quad([u+.037,v,z-.062],[u+.037,0,z+H-.062],[u-.037,0,z+H-.062],[u-.037,v,z-.062],'#7b553b');
   }
   br.box(u,0,z-.065,.09,room.h*1.90,.105,'#775540');
  }
  br.box(0,0,z+H-.032,room.w*1.54,.07,.077,'#9f7450');
 }
}
export function addFittedTent(mesh,b,base,tall,stage=100){
 const br=painter(mesh,b,base),style=architectureStyle(b),layout=fittedBuildingPlan(b),
       {room:{w,h:d},poly,door:{half}}=layout;
 const opening=Math.min(1.14,tall*.70),back=style.landmark==='wedge'?tall*.63:tall;
 flat(br,poly,0,'#9a7650');
 for(const [u,v] of poly)br.box(u*.955,v*.955,0,.047,.047,.16,'#ac7b52');
 if(stage===25)return;
 for(const u of [-w,w]){
  for(const side of [-1,1]){
   const v=side*(half+.037);
   br.box(u*.98,v,0,.048,.048,opening,'#77563e');
  }
  br.box(u*.98,0,opening-.024,.055,2*half+.11,.049,'#8c684b');
 }
 br.box(0,0,tall-.043,2*w,.069,.073,'#997154');
 for(const side of [-1,1]){
  const v=side*d;
  br.quad([-w,v,.05],[w,v,.05],[w,0,tall],[-w,0,back],shade(style.tiles,side*.074));
  if(stage===50)break;
 }
 if(stage===50)return;
 const cloth=shade(style.tiles,-.08);
 // Sew separate front panels, leaving the exact walk-through opening.
 for(const side of [-1,1]){
  const a=[w,side*d,.045],b=[w,side*half,.045],c=[w,side*half,opening];
  const e=[w,side*(half+(d-half)*.35),opening];
  br.tri(a,b,c,cloth);
  br.tri(a,c,e,cloth);
  br.tri(c,e,[w,0,tall],cloth);
 }
 br.tri([w,-half,opening],[w,half,opening],[w,0,tall],cloth);
 if(b.campTent&&stage===100){
  const v=style.variant,home=style.race,ink=home==='Goblin'?'#cfb958':home==='Orc'?'#d5a178':
   ({market:'#ede3bd',barracks:'#c96a4b',store:'#c19b69',gatherer:'#a8c678',lumber:'#e6b981'})[b.type]??'#dec294';
  // Follow both triangles of each roof, including the lowered wedge ridge.
  for(const side of [-1,1]){
   const pt=(x,y)=>[w*(2*x-1),side*d*y,.064+(tall-.05)*(1-y)-(tall-back)*Math.max(0,1-y-x)];
   for(let i=0;i<3+v;i++){
    const x=(i+.5)/(3+v),a=.32/(3+v);
    br.quad(pt(x-a,.64),pt(x,.43-v*.04),pt(x+a,.64),pt(x,.83),ink);
   }
   for(const x of [.08,.92]){
    for(let i=0;i<8;i++){
     const y=i/8;
     br.quad(pt(x-.014,y),pt(x+.014,y),pt(x+.014,y+.125),pt(x-.014,y+.125),ink);
    }
   }
  }
  br.box(w-.12,0,tall-.046,.044,.044,.327,'#634229');
  br.tri([w-.12,0,tall+.26],[w-.12,0,tall+.109],[w-.5,.071,tall+.16],ink);
 }
 if(stage===100)br.tri([-w,d,.045],[-w,-d,.045],[-w,0,back],shade(style.tiles,-.15));
}

export function addFittedSiteScaffolds(mesh,b,base,phase){
 const br=painter(mesh,b,base),{poly}=fittedBuildingPlan(b);
 const height=phase===25?.52:phase===50?1.10:1.58;
 for(let i=1;i<poly.length;i++){
  const [u,v]=poly[i];br.box(u,v,0,.108,.108,height,'#895e40');
 }
 for(let i=1;i+1<poly.length;i++)edge(br,poly[i],poly[i+1],height-.075,.075,.098,'#9c704d');
}


export function addFittedMarker(mesh,b,base,stage=100){
 const br=painter(mesh,b,base,0);
 br.box(0,0,-.058,.25,.22,.17,'#796e62');
 if(stage<50)return;
 br.box(0,0,.05,.058,.063,stage===50?.92:1.43,'#865e43');
 if(stage<75)return;
 br.box(0,0,1.46,.118,.108,.071,'#b9915c');
 if(stage===100){
  const dye=b.factionColor??b.heraldry?.color??'#a65c57';
  br.quad([.03,-.02,1.42],[.58,.01,1.40],[.50,.055,1.09],[.03,-.02,1.15],dye);
 }
}
export function addFittedWell(mesh,b,base,stage=100){
 const br=painter(mesh,b,base),unit=b.roomDesign===1?1.5:1;
 const p=(r,t,z)=>[r*Math.cos(t)*unit,r*Math.sin(t)*unit,z*unit];
 const ring=stage===25?.16:.41,outer=.57,inner=.40;
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,n=(i+1)*Math.PI/6,stone=i%2?'#a6a195':'#918b7d';
  br.quad(p(outer,a,0),p(outer,n,0),p(outer,n,ring),p(outer,a,ring),stone);
  br.quad(p(outer,a,ring),p(outer,n,ring),p(inner,n,ring),p(inner,a,ring),'#bbb2a1');
  br.quad(p(inner,a,ring),p(inner,n,ring),p(inner,n,.044),p(inner,a,.044),'#756d61');
  if(stage===100)br.tri([0,0,.12*unit],p(inner,a,.12),p(inner,n,.12),'#73999a');
 }
 if(stage<75)return;
 for(const u of [-.43,.43])br.box(u*unit,0,.25*unit,.115*unit,.10*unit,.98*unit,'#805a41');
 br.box(0,0,1.17*unit,1.02*unit,.087*unit,.108*unit,'#a1724c');
 if(stage<100)return;
 br.box(0,0,.27*unit,.026*unit,.030*unit,.96*unit,'#bb9c6e');
 br.box(0,0,.24*unit,.175*unit,.156*unit,.147*unit,'#72523c');
}
