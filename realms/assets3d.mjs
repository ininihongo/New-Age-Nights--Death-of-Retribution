import {choreograph} from './melee-motion.mjs';
import {addSupplyParcelModel} from './subclass-supply-art.mjs';
import {CLASS_PROPS,classPropKind,classPropInBag,addClassPropModel} from './subclass-props.mjs';
import {animal,carapace,raider,raiderArm,kinLimb} from './faceted-fauna.mjs';
import {frame,loose,fieldTool,conveyance,remains,townsfolk,facets} from './frontier-art.mjs';
import {motionTraits,creatureFoot,drawJointedLeg,HUMANOID_GAIT_RATE,HUMANOID_VISUAL_REACH} from './procedural-locomotion.mjs';
import {addWayfarerDoor,addWayfarerServiceEntrance,addWayfarerWorksiteLandmark,addWayfarerTowerCap,addWayfarerExterior,addWayfarerFixture,addWayfarerGate,addWayfarerWorldMesh,WAYFARER_BUILDINGS,WAYFARER_YARD} from './wayfarer-world.mjs';
import {addFittedBuildingBody,addFittedDoor,addFittedFloor,addFittedInteriorWalls,addFittedMarker,addFittedTent,addFittedWell} from './fitted-buildings.mjs';
export {addWayfarerMarketStall,addWayfarerCemetery} from './wayfarer-world.mjs';
import {addWayfarerEquipment,addWayfarerDrop,addWayfarerObject,addWayfarerHeldBasket,wayfarerSupportGrip} from './wayfarer-items.mjs';
import {addWayfarerAssembly,wayfarerAssemblyStage} from './wayfarer-assembly.mjs';
import {addFittedJailCells} from './fitted-world-features.mjs';
import {realmTwoHanded} from './gear.mjs';
import {realmStrideAxes} from './march.mjs';
import {rootedTimber,woodyDebris} from './wildwood.mjs';
import {resourceBaseDesign,resourceDesignStyle} from './resource-designs.mjs';
import {FORT_WIDTH,FORT_DECK,FORT_STAIR_RUN,FORT_STAIR_WIDTH,FORT_TOWER_DECK} from './fortifications.mjs';
import {addChieftainRegalia,chieftainArt,hostileBodyArt} from './hostile-visuals.mjs';
import {addCartCargo,paintFlatCartCargo} from './cart-cargo-art.mjs';
import {sampleActorWork,workCargoInk,workLogStack,visibleWorkEquipment} from './work-visual.mjs';
import {realmHandPresentation} from './sim.mjs';
import {foundationBodyScale} from './character-foundations.mjs';
import {addWayfarerCharacter,loadWayfarerCharacters,wayfarerCharactersReady} from './wayfarer-character.mjs';
import {resourceBundle,sculptBundle,sculptResource,sculptGrass,grassUniformScale} from './resource-art.mjs';
import {humanAppearance,appearancePalette,adultClothedProfile} from './appearance.mjs';
import {REALM_FLORA} from './world.mjs';
import {wildType,oozeMass,oozeTint} from './wildlife.mjs';
import {YARD_FURNITURE,architectureStyle,architectureBounds,architectureOutline,architectureWindows,architectureDoorless,architectureTent,architectureTentHeight,campTentProfile,entranceSign,architectureFurnishings,buildingSconce,drawFurnitureParts,drawNoticePosterParts,noticePosterStages} from './architecture.mjs';
// Original, dependency-free low-poly meshes. X/Y are the terrain plane, H is up.
const tau=Math.PI*2;
const wristGripWeapons=new Set(['sword','axe','hatchet','greatclub','wand','quarterstaff','spellstaff','shepherdCrook']);
const rings=Array.from({length:13},(_,n)=>Array.from({length:n},(_,i)=>[Math.cos(tau*i/n),Math.sin(tau*i/n)]));
const minmax=(x,a,b)=>Math.min(b,Math.max(a,x));
const ratio=(mix,a,b)=>a+(b-a)*minmax(mix,0,1);
const palettes={
 spring:['#416849','#659554','#99b96b','#f3a6a1'],
 summer:['#395b38','#547e46','#779c51','#df7660'],
 fall:['#67432d','#ac6d3b','#d1a35c','#df8c54'],
 winter:['#405f55','#57756c','#88a09a','#a8b49a']
};
const cloth=['#9f5a43','#517874','#ad7947','#697e47','#795f8a','#525f8b','#9b6260'];
const linen=['#b69a76','#d8b67d','#d5c5a1','#b98e77','#a5af92'];
const skin=['#d3a277','#8b593b','#e3b78d','#ab7954','#bb8463'];
const hair=['#433025','#6a4637','#a87b49','#322c2a','#c6b899'];
const rockColors=['#707771','#838780','#9b9c89'];
const colorInt=s=>parseInt(s.slice(1),16);
const mixColor=(a,b,t)=>{
 const c=colorInt(a),d=colorInt(b);let out='#';
 for(const j of [16,8,0])out+=Math.round(ratio(t,(c>>j)&255,(d>>j)&255)).toString(16).padStart(2,'0');
 return out;
};
const shadePalette=new Map();
const shade=(a,t)=>{
 let levels=shadePalette.get(a);
 if(!levels){
  if(shadePalette.size>=1024)shadePalette.clear();
  shadePalette.set(a,levels=new Map());
 }
 let ink=levels.get(t);
 if(ink===undefined){
  ink=t>=0?mixColor(a,'#fff5d9',t):mixColor(a,'#1e2732',-t);
  if(levels.size>=64)levels.clear();levels.set(t,ink);
 }
 return ink;
};
const phase=(s,i)=>{const a=Math.sin((s+.37)*337.729+i*178.673)*43587.63;return a-Math.floor(a);};
const lists=Object.values(palettes);
function palette(c){
 const a=lists[c?.index]??lists[0],b=lists[c?.blendTo]??a;
 return c?.blend?a.map((a,i)=>mixColor(a,b[i],c.blend)):a;
}
function prism(mesh,x,y,h,rx,ry,rx2,ry2,height,col,n=6,yaw=0,topCol=col,leanX=0,leanY=0){
 const ca=Math.cos(yaw),sa=Math.sin(yaw),r=rings[n];
 const lo=r.map(([c,s])=>[x+c*rx*ca-s*ry*sa,y+c*rx*sa+s*ry*ca,h]);
 const hi=r.map(([c,s])=>[x+leanX+c*rx2*ca-s*ry2*sa,y+leanY+c*rx2*sa+s*ry2*ca,h+height]);
 for(let i=0;i<n;i++){
  const j=(i+1)%n,ink=shade(col,i%3===0?-.08:i%3===1?.03:0);
  if(rx2||ry2)mesh.quad(lo[i],lo[j],hi[j],hi[i],ink);else mesh.tri(lo[i],lo[j],hi[i],ink);
  if(rx2||ry2)mesh.tri([x+leanX,y+leanY,h+height],hi[i],hi[j],topCol);
 }
}
function jewel(mesh,x,y,h,rx,ry,height,col,n=6,yaw=0,offset=.45){
 const ca=Math.cos(yaw),sa=Math.sin(yaw);
 const belt=rings[n].map(([c,s])=>[x+c*rx*ca-s*ry*sa,y+c*rx*sa+s*ry*ca,h+height*offset]);
 const tip=[x+rx*.13,y-ry*.05,h+height],floor=[x,y,h];
 for(let i=0;i<n;i++){
  const j=(i+1)%n;
  mesh.tri(belt[i],belt[j],tip,shade(col,i%3===1?.06:i%3===2?-.10:0));
  mesh.tri(belt[j],belt[i],floor,shade(col,-.14));
 }
}
function localBoxes(mesh,x,y,h,yaw){
 const cs=Math.cos(yaw),sn=Math.sin(yaw);
 return (a,b,z,w,d,t,col,turn=0)=>mesh.box(x+a*cs-b*sn,y+a*sn+b*cs,h+z,w,d,t,col,yaw+turn);
}
export const TREE_FALL_SECONDS=1.4;
export function resourceVisualScale(node){
 const cap=node?.treeCap??node?.cap;
 return (Number.isFinite(cap)&&cap>0?minmax(cap<=11?.61+.067*cap:1.347+Math.log2(cap/11)*.13,.68,1.62):1)*(node?.form??1)*(node?.kind==='bush'&&node.form!=null?1.08:1);
}
export function treeFallPose(node,time,variation=.5){
 if(!rootedTimber(node?.kind)||!Number.isFinite(node.fellAt))return null;
 const age=time-node.fellAt;
 if(!Number.isFinite(age)||age>=TREE_FALL_SECONDS)return null;
 const step=minmax(age/1.06,0,1),angle=(Math.PI/2-.045)*step*step;
 const x=node.fallX,y=node.fallY;
 const bearing=Number.isFinite(x)&&Number.isFinite(y)&&(x||y)?Math.atan2(y,x):tau*variation;
 return {angle,x:Math.cos(bearing),y:Math.sin(bearing),opacity:minmax((TREE_FALL_SECONDS-age)/.31,0,1)};
}
export function addFallingTreeModel(mesh,node,x,y,h,variation,climate,time,detail=0){
 const pose=treeFallPose(node,time,variation);
 if(!pose||pose.opacity<=0)return;
 const {angle,x:dx,y:dy,opacity}=pose,c=Math.cos(angle),s=Math.sin(angle),k=resourceVisualScale(node);
 const swivel=([a,b,z])=>{
  const u=a*dx+b*dy,v=-a*dy+b*dx,w=u*c+z*s;
  // The settled canopy contracts into the cut tile on the opaque GPU path.
  return [x+(dx*w-dy*v)*opacity,y+(dy*w+dx*v)*opacity,Math.max(h+.045,h+.24+(z*c-u*s)*opacity)];
 };
 const tree={
  tri(a,b,d,color){mesh.tri(swivel(a),swivel(b),swivel(d),color,opacity);},
  quad(a,b,d,e,color){this.tri(a,b,d,color);this.tri(a,d,e,color);}
 };
 addLandscapeModel(tree,node.kind==='deadStump'?'deadTree':'tree',0,0,0,variation,climate,k,REALM_FLORA[node.species],true,null,detail);
}
export function addLandscapeModel(mesh,kind,x,y,h,variation=.5,climate,sizeScale=1,plant=null,hasFruit=true,deposit=null,detail=0,axes=null,habitat='meadow'){
 if(!kind||kind==='clear')return;
 if(kind==='grass'||woodyDebris(kind)||detail>0){
  const uniform=kind==='grass'?grassUniformScale(axes):1;
  const [sx,sy,sz]=kind==='grass'?[uniform,uniform,uniform]:axes??[1,1,1];
  const at=([a,b,z])=>[x+a*sizeScale*sx,y+b*sizeScale*sy,h+z*sizeScale*sz];
  const local={tri(a,b,d,color){mesh.tri(at(a),at(b),at(d),color);}};
  if(kind==='grass')sculptGrass(local,variation,climate,detail,habitat);
  else sculptResource(local,kind,variation,climate,plant,hasFruit,deposit,detail);
  return;
 }
 // Lightweight distant silhouettes share the same proportions and base
 // identity as the detailed model, without generating expensive faces.
 if(resourceBaseDesign(kind,hasFruit))variation=.5;
 else{
  const style=resourceDesignStyle(variation),sink=mesh,tree=kind==='tree';
  const at=([a,b,c])=>[x+(a-x)*style.width+(c-h)*(tree?style.lean*.51:style.lean*.32),
   y+(b-y)*style.depth+(c-h)*style.side*.58,h+(c-h)*style.height];
  mesh={tri(a,b,c,col){sink.tri(at(a),at(b),at(c),col);},quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col);}};
 }
 const q=palette(climate),r=variation,snow=minmax(climate?.snowCover??0,0,1),angle=r*tau;
 if(kind==='spring'){
  prism(mesh,x,y,h,.34,.29,.29,.24,.07,'#687873',8,angle,'#526e6a');
  prism(mesh,x,y,h+.064,.25,.20,.25,.20,.018,'#4f979c',8,angle,'#75bec2');
  jewel(mesh,x-.16,y+.11,h+.05,.083,.071,.10,'#8f9b8e',5,angle);
  return;
 }
 if(kind==='stone'||kind==='rock'){
  const a=rockColors[resourceDesignStyle(r).rock%3],k=(.87+r*.26)*sizeScale;
  jewel(mesh,x-.06,y+.015,h,.29*k,.22*k,.51*k,a,7,angle);
  jewel(mesh,x+.21*k,y+.085*k,h,.14*k,.15*k,.25*k,shade(a,-.12),5,angle+.6);
  const vein=({ore:'#9c6548',gold:'#dec078',crystal:'#86dcdf'})[deposit];
  if(vein)for(let i=0;i<3;i++)jewel(mesh,x+(.11*i-.15)*k,y-.11*k,h+(.16+i*.013)*k,.047*k,.048*k,.15*k,vein,5,angle+i);
  if(snow>.32)jewel(mesh,x-.07,y+.005,h+.30*k,.21*k,.16*k,.16*k,mixColor(a,'#edf3ed',snow),6,angle);
  return;
 }
 if(kind==='stump'){
  prism(mesh,x,y,h,.21*sizeScale,.18*sizeScale,.13*sizeScale,.12*sizeScale,.25,'#725337',8,angle,'#bf9865');
  prism(mesh,x,y,h+.251,.082*sizeScale,.073*sizeScale,.082*sizeScale,.073*sizeScale,.006,'#705033',8,angle,'#a78158');
  return;
 }
 if(kind==='bush'){
  if(plant?.form==='grain'){
   const style=resourceDesignStyle(r),blades=hasFruit?Math.min(5,style.blade):4;
   for(let i=0;i<blades;i++){
    const a=angle+i*2.39996,xx=x+Math.cos(a)*.18*sizeScale,yy=y+Math.sin(a)*.18*sizeScale,z=h+(.27+.084*(i%3))*sizeScale;
    prism(mesh,xx,yy,h,.014,.014,.008,.008,z-h,'#8b9959',4,a);
    if(hasFruit)jewel(mesh,xx,yy,z-.06,.028,.022,.162*sizeScale,'#d7b477',5,a);
   }
   return;
  }
  const bushHeight=plant?.form==='low'?.64:plant?.form==='upright'?1.48:plant?.form==='canes'?1.25:1;
  for(let i=0;i<3;i++){
   const a=angle+i*tau/3,dx=Math.cos(a)*.17*sizeScale,dy=Math.sin(a)*.13*sizeScale,z=(.31+phase(r,i)*.19)*sizeScale*bushHeight;
   if(bushHeight>1.15)prism(mesh,x+dx*.6,y+dy*.6,h,.019,.017,.013,.013,z*.67,'#766744',5,a);
   jewel(mesh,x+dx,y+dy,h,.22*sizeScale,.18*sizeScale,z,mixColor(i%2?q[1]:q[0],'#dce9e4',snow*.33),6,a);
   const berries=climate?.index===3&&snow>.38?1:2;
   for(let b=0;b<(hasFruit?berries:0);b++)jewel(mesh,x+dx+.12*Math.cos(a+b),y+dy+.115*Math.sin(a+b),h+z*(.57+b*.13),.032,.031,.056,plant?.berry??q[3],5,a+b);
  }
  return;
 }
 if(kind==='sapling'){
  prism(mesh,x,y,h,.043,.043,.026,.026,.44,'#745239',5,angle);
  jewel(mesh,x,y,h+.25,.15,.13,.42,q[1],6,angle);
  return;
 }
 if(kind==='tree'){
  const size=(.82+r*.32)*sizeScale*(plant?.scale??1);
  // Three recognizable silhouettes: spruce, round oak, and narrow birch.
  if(plant?.shape==='cone'){
   prism(mesh,x,y,h,.105,.10,.067,.063,1.33*size,'#71545e',6,angle);
   const evergreen=plant?['#365947','#476c51','#547f60']:q;
   for(let n=0;n<3;n++){
    const a=h+size*(.56+n*.39),radius=size*(.56-.13*n);
    prism(mesh,x,y,a,radius,radius*.88,.035,.034,size*.70,mixColor(evergreen[n%2],'#ddebe8',snow*(.10+.12*n)),7,angle+n*.39);
    if(snow>.30)prism(mesh,x,y,a+size*.27,radius*.69,radius*.61,.016,.014,size*.45,mixColor(evergreen[2],'#e9f1ed',snow*.89),7,angle+n*.39+.04);
   }
  }else if(!plant||['round','droop'].includes(plant.shape)){
   prism(mesh,x,y,h,.13,.104,.082,.072,1.02*size,plant?.bark??'#6d4e37',7,angle,'#9e7653',.045,-.035);
   const droop=plant?.shape==='droop';
   const a=droop?[[0,0,.48,.98],[.36,.08,.27,.85],[-.34,-.13,.28,.83],[.02,.30,.29,.85]]:[[0,0,.51,1.03],[.30,.08,.37,.72],[-.23,-.13,.36,.77],[.02,.26,.28,.62]];
   for(let i=0;i<a.length;i++){
    const [dx,dy,rad,tall]=a[i],cx=x+dx*size,cy=y+dy*size;
    jewel(mesh,cx,cy,h+size*((droop&&i ? .22 : .61)+(i===0?.14:0)),rad*size,rad*.84*size,tall*size,mixColor(q[i%3],'#e5ede3',snow*.36),7,angle+i*.61);
   }
  }else{
   prism(mesh,x,y,h,.077,.071,.046,.045,size*1.30,plant?.bark??'#c6b292',6,angle,'#e0cfad',-.075,.019);
   for(let i=0;i<3;i++)prism(mesh,x-i*.017,y+.017,h+.24+i*.26,.077-i*.009,.07-i*.007,.074-i*.009,.067-i*.007,.033,'#6d5d4b',6,angle);
   for(let i=0;i<3;i++)jewel(mesh,x+Math.cos(angle+i*2.1)*size*.21,y+Math.sin(angle+i*2.1)*size*.15,h+size*(.68+i*.26),size*(.29-i*.026),size*.24,size*.67,mixColor(q[(i+1)%3],'#e7efed',snow*.49),6,angle+i);
  }
 }
}
function idNumber(v){
 let n=2166136261;
 for(const a of String(v??''))n=Math.imul(n^a.charCodeAt(0),16777619);
 return n>>>0;
}
function actorForward(o){if(Number.isFinite(o.aimX)&&Number.isFinite(o.aimY)&&(o.aimX||o.aimY))return Math.atan2(o.aimY,o.aimX);return o.face<0?Math.PI:0;}
// A player swing is authored in body space. NPC tells retain their aim.
export function meleeVisualHeading(o,cue,time=Infinity){return o.role&&(!cue.combo||time<cue.impact)?actorForward(o):Math.atan2(cue.y,cue.x);}
// Drawbridge Kick keeps its supporting foot planted while the other
// chambers, extends at the actual authority contact midpoint, then
// retracts. This cue never changes physical timing or hit reach.
export function kickMotion(cue,clock){
 if(!cue?.kick||clock<cue.start||clock>=cue.end)return null;
 const ease=u=>{u=minmax(u,0,1);return u*u*(3-2*u);};
 const impact=cue.hitAt??(cue.impact+(cue.contactEnd-cue.impact)*.5);
 if(clock<cue.impact)return {lift:ease((clock-cue.start)/Math.max(.001,cue.impact-cue.start)),extend:0};
 if(clock<impact)return {lift:1,extend:ease((clock-cue.impact)/Math.max(.001,impact-cue.impact))};
 const retract=1-ease((clock-impact)/Math.max(.001,cue.end-impact));
 return {lift:retract,extend:retract};
}
export function meleeComboPose(cue,clock){
 if(!cue?.combo)return null;
 if(cue.style)return choreograph(cue,clock);
 const half=cue.half??1.08,max=Math.max(1,Math.min(4,cue.combo));
 const at=minmax((clock-cue.impact)/Math.max(.001,cue.contactEnd-cue.impact),0,1)*max;
 const i=Math.min(max-1,Math.floor(at)),cut=at-i,dir=i%2?-1:1,from=-half*dir;
 const settle=minmax((clock-cue.contactEnd)/Math.max(.001,cue.end-cue.contactEnd),0,1);
 const preparation=minmax((clock-cue.start)/Math.max(.001,cue.impact-cue.start),0,1);
 return {i,cut,dir,from,settle,phase:clock<cue.impact?ratio(preparation,-.32,-half):ratio(settle,from+2*half*dir*cut,.35)};
}
// Sample the sweep and recovery at 2x speed, anchored to the server's
// impact/release time. No hitboxes, missiles, cooldowns or world time move.
export function attackAnimationClock(cue,time){
 if(cue?.archeryDrawing)return Math.max(cue.start,Math.min(time,cue.impact-.000001));
 if(cue?.combo)return time;
 if(!cue||!(cue.kind==='melee'||cue.kind==='ranged'||cue.kind==='magic'))return time;
 const anchor=cue.hitAt??cue.impact;
 if(cue.kind==='melee'&&cue.hitAt!=null&&cue.impact>cue.start){
  // The 2x sweep is still centred on the hit. Fill its former dead
  // time with visible preparation starting on the first input frame.
  const cutStart=(cue.impact+anchor)*.5;
  if(time<cutStart)return cue.start+(time-cue.start)*(cue.impact-cue.start)/(cutStart-cue.start);
 }
 return anchor+(time-anchor)*2;
}
function addBeastModel(mesh,o,h,spec,time,combatTime){
 const x=o.x,y=o.y,yaw=actorForward(o),c=Math.cos(yaw),s=Math.sin(yaw),physical=foundationBodyScale(o);
 const floor=h,beat=(o.gait??0)*1.75;
 if(o.footPlacement&&o.hp>0&&!o.dead&&spec.shape!=='ooze')
  h+=physical*Math.min(1,(o.stride??0)*2.3)*(.011-.011*Math.cos(beat*2-.64));
 const at=(a,b)=>[x+(c*a-s*b)*physical,y+(s*a+c*b)*physical];
 const box=(a,b,z,w,d,t,color)=>{const q=at(a,b);mesh.box(...q,h+z*physical,w*physical,d*physical,t*physical,color,yaw);};
 const gem=(a,b,z,w,d,t,color,n=7)=>{const q=at(a,b);jewel(mesh,...q,h+z*physical,w*physical,d*physical,t*physical,color,n,yaw);};
 const color=spec.shape==='ooze'?oozeTint(spec.color,o):spec.color,light=spec.accent,shadow=shade(color,-.23);
 if(o.dead||o.hp<=0){gem(0,0,0,.38,.25,.12,shadow);return;}
 const cue=o.presentation?o.presentation.cue:o.combatCue,clock=attackAnimationClock(cue,o.presentation?.time??combatTime);
 const start=cue?.combo||cue?.hitAt!=null?cue.impact:cue?.start;
 const work=o.workPose?.cargo==='meat'&&sampleActorWork(o,combatTime),feed=work?.kind==='forage'?work.bend/.36:0;
 const combo=meleeComboPose(cue,clock);
 const snap=feed*.075+(combo&&clock>=start&&clock<cue.contactEnd?.12*Math.sin(Math.PI*combo.cut):!combo&&cue&&clock>=start&&clock<(cue.contactEnd??0)? .12*Math.sin(Math.PI*minmax((clock-start)/(cue.contactEnd-start),0,1)):0);
 const eye=(a,b,z)=>box(a,b,z,.039,.033,.025,'#ffe09d');
 if(spec.shape==='ooze'){
  const k=oozeMass(o),wobble=.04*Math.sin(1.6*time+idNumber(o.id)%17);
  const spit=cue?.kind==='ranged'&&clock>=cue.start&&clock<=cue.end;
  const brace=spit?.08*Math.sin(Math.PI*minmax((clock-cue.start)/(cue.end-cue.start),0,1)):0;
  const gel=(a,b,z,w,d,t,hue,n)=>gem(a*k,b*k,z*k,w*k,d*k,t*k,hue,n);
  gel(.12+snap,0,0,.31+brace,.32,.31+wobble-brace*.32,color,7);
  gel(-.21,0,0,.30,.25,.15-wobble,shadow,6);
  for(const d of [-1,1])eye(.26*k,d*.099*k,.149*k);
  const core=facets(mesh,frame(x,y,h,yaw,k));
  for(let i=0;i<3;i++)core.gem(.164*Math.cos(time+i*2),.157*Math.sin(time+i*2),.226+wobble+.043*Math.sin(time*3+i),.053,.061,.06,light,5);
  gel(-.05,0,.17,.075,.09,.10,light,5);return;
 }
 if(spec.shape==='spider'||spec.shape==='shell')
  carapace(mesh,o,h,floor,yaw,physical,spec.shape,color,light,snap,feed);
 else animal(mesh,o,h,floor,yaw,physical,time,spec.shape,color,feed*.22,snap);
}
// Jaw width, temple width, face length, and cheek height. The same
// proportions drive the 3D actor and the classic-map avatar.
const heads={
 oval:[.88,1,1.03,.99],round:[1.01,1.08,.91,.94],square:[1.14,1.04,.95,.96],
 long:[.93,.91,1.12,1.07],heart:[.72,1.08,1.01,.99],angular:[1.02,.94,1.05,1.04],
 diamond:[.73,.91,1.07,1.12],pear:[1.14,.89,.98,1.01],'soft-square':[1.04,1.01,.90,.97],narrow:[.81,.89,1.11,1.02]
};
export function humanHeadShape(look){return Object.hasOwn(heads,look.head)?heads[look.head]:heads.oval;}
// Motion interpolation builds fresh actor objects every frame. Keep stable
// cosmetic identity by actor rather than recalculating seeded options on
// every graphics pass. A changed save record replaces the cache entry.
const humanVisualCache=new Map();
export function humanVisual(o,seed=0){
 const id=o.familyIdentity??o.id??o.name;
 if(id==null){const look=humanAppearance(o,seed);return {look,visual:appearancePalette(look),fit:adultClothedProfile(o,look,seed)};}
 const key=seed+'/'+id+'/'+(o.role?o.life??0:'resident');
 const prev=humanVisualCache.get(key);
 if(prev&&prev.source===o.appearance&&prev.gender===o.gender&&prev.adult===(!o.child&&!(Number.isFinite(o.age)&&o.age<18)))return prev;
 const look=humanAppearance(o,seed);
 const next={source:o.appearance,gender:o.gender,adult:!o.child&&!(Number.isFinite(o.age)&&o.age<18),look,visual:appearancePalette(look),fit:adultClothedProfile(o,look,seed)};
 if(humanVisualCache.size>=2048)humanVisualCache.delete(humanVisualCache.keys().next().value);
 humanVisualCache.set(key,next);
 return next;
}
export function actorVisualHeight(o,seed=0){
 const scale=o.subclassBodyScale===.65?.65:1;
 if(o.creature||o.hostileForm||o.warKind||o.dead)return (hostileBodyArt(o)?.height??1)*scale;
 return (o.child?.66:1)*humanVisual(o,seed).visual.height*scale;
}
function humanHair(joint,box,style,tone,lean,width,cap,n,detail){
 if(style==='bald')return;
 const shadow=shade(tone,-.14),highlight=shade(tone,.15);
 const band=(a,b,z,x,y,w,d,h,c=tone,k=7)=>joint(a*width,b+lean,z+n,x,y*width,w,d*width,h,c,k);
 const tuft=(a,b,z,w,d,h,c=tone,turn=0)=>box(a*width,b+lean,z+n,w*width,d,h,c,turn);
 if(style==='cropped'){
  band(0,0,.914,.106*cap,.103,.075*cap,.072,.046,tone,detail?7:5);tuft(0,-.067,.866,.139,.050,.069,shadow);return;
 }
 // These styles keep their defining outline at either geometry detail level.
 if(style==='twin-braids'||style==='crown-braid'||style==='shag'||style==='bob'||style==='long-waves'||style==='topknot'){
  const crown=style==='crown-braid',knot=style==='topknot';
  band(0,-.014,.915,.109*cap,.106,.075*cap,.076,knot?.059:.072,tone,detail?8:5);
  if(style==='twin-braids'){
   for(const side of [-1,1]){
    tuft(side*.092,-.065,.711,.054,.064,.219,shadow,side*.16);
    if(detail)for(let i=0;i<4;i++)tuft(side*(.091+i*.006),-.067-i*.003,.875-i*.052,.068,.067,.035,i%2?tone:highlight,side*(i%2?-.25:.20));
    tuft(side*.11,-.077,.715,.056,.062,.017,'#b58a54');
   }
  }else if(crown){
   for(let i=0;i<(detail?8:4);i++){
    const phi=i*tau/(detail?8:4);
    band(Math.sin(phi)*.078,Math.cos(phi)*.062,.961,.036,.034,.033,.029,.043,i%2?highlight:shadow,detail?6:5);
   }
  }else if(knot){
   tuft(0,-.073,.867,.141,.056,.055,shadow);
   band(0,-.031,1.007,.047,.050,.039,.038,.076,highlight,detail?7:5);
   tuft(0,-.031,1.005,.083,.081,.015,'#b8965a');
  }else{
   const shag=style==='shag',long=style==='long-waves',z=long?.647:shag?.796:.744;
   tuft(0,-.080,z,.161,.059,long?.277:shag?.12:.165,shadow);
   for(const side of [-1,1]){
    tuft(side*.087,-.023,z,.059,.131,long?.257:shag?.126:.142,tone,side*(shag?.32:.07));
    if(detail&&long){
     band(side*.116,-.043,.655,.037,.034,.032,.031,.125,highlight,6);
     band(side*.097,-.039,.610,.029,.033,.035,.034,.061,tone,6);
    }
   }
   tuft(shag?.045:-.038,.072,.908,shag?.122:.095,.086,shag?.066:.048,highlight,shag?.36:-.21);
  }
  return;
 }
 if(!detail){
  // Keep the bulk/outline from each style; merge the small braids, coils and
  // locks into a few solid forms that are still legible at distant scale.
  const top=style==='crest'?.118:style==='undercut'?.086:style==='curly'?.078:.069;
  band(0,-.012,.914,.109*cap,style==='undercut'?.095:.109,.075*cap,.074,top,tone,5);
  if(style==='braid'||style==='ponytail'){
   const braid=style==='braid';
   tuft(braid?-.063:.006,-.129,braid?.68:.73,.069,.088,braid?.24:.19,shadow,braid?.16:0);
  }else if(style==='shoulder'||style==='locks'){
   for(const d of [-1,1])tuft(d*.088,-.054,.72,style==='locks'?.075:.061,.144,.21,shadow,d*.13);
  }else if(style==='bun')band(0,-.091,.930,.058,.059,.041,.041,.085,highlight,5);
  else if(style==='sidepart'||style==='swept')
   tuft(style==='sidepart'?.042:-.045,.055,.928,.13,.104,.056,highlight,style==='sidepart'?.26:-.26);
  else tuft(0,-.069,.843,.153,.064,.080,shadow);
  return;
 }
 const crown=.069+(style==='crest'?.025:style==='curly'?.012:0);
 band(0,-.012,.911,.109*cap,style==='undercut'?.095:.109,.075*cap,.074,crown,tone,8);
 if(style==='sidepart'||style==='swept'){
  const sign=style==='sidepart'?1:-1;
  tuft(sign*.047,.071,.927,style==='sidepart'?.119:.133,.093,.054,highlight,sign*.26);
  tuft(-sign*.047,-.004,.877,.052,.145,.082,shadow,-sign*.14);
  tuft(0,-.069,.870,.157,.064,.057,tone);
 }else if(style==='curly'){
  for(let i=0;i<7;i++){
   const phi=i*tau/7,a=Math.sin(phi)*.082,b=Math.cos(phi)*.075;
   band(a,b,i%2?.904:.922,.034,.035,.023,.022,.056,i%3?highlight:shadow,5);
  }
  tuft(0,-.073,.843,.152,.064,.078,tone);
 }else if(style==='undercut'||style==='crest'){
  const lofty=style==='crest';
  for(let i=0;i<(lofty?4:3);i++)band(lofty?.008:.027,.064-i*.052,.945,.035,.043,.022,.019,lofty?.087:(.055-i*.007),i%2?tone:highlight,5);
  for(const d of [-1,1])tuft(d*.080,-.030,.882,.025,.094,.047,shadow);
 }else if(style==='bun'){
  tuft(0,-.074,.861,.145,.061,.066,shadow);
  band(0,-.091,.930,.061,.062,.039,.039,.087,highlight,7);
  tuft(0,-.113,.942,.060,.044,.027,shadow);
 }else if(style==='ponytail'||style==='braid'){
  const braided=style==='braid',a=braided?-.062:.005;
  tuft(0,-.073,.843,.155,.062,.087,shadow);
  for(let i=0;i<(braided?5:4);i++){
   const side=a+(braided?(i%2?.017:-.017):0),behind=-.105-i*.015;
   band(side,behind,.873-i*.048,.046-i*.004,.050-i*.005,.030-i*.003,.037-i*.004,.058,i%2?highlight:tone,6);
  }
  tuft(a,-.103,.893,.053,.033,.029,'#bd8754');
 }else if(style==='shoulder'||style==='locks'){
  const locks=style==='locks';
  for(const d of [-1,1]){
   tuft(d*.079,-.039,.759,.062,.134,.172,shadow,d*.16);
   for(let i=0;i<(locks?3:2);i++){
    const a=d*(.072+i*.017);
    band(a,-.058+i*.025,.718+i*.027,.031,.034,.022,.027,.133,i%2?highlight:tone,locks?5:6);
   }
  }
  tuft(0,-.081,.766,.133,.063,.148,shadow);
 }else tuft(0,-.077,.852,.153,.055,.075,shadow);
}
function workBeam(mesh,a,b,width,thick,tone,sideX,sideY){
 const w=width*.5,d=thick*.5;
 const corner=(v,s,u)=>[v[0]+sideX*w*s,v[1]+sideY*w*s,v[2]+d*u];
 const A=corner(a,-1,-1),B=corner(a,1,-1),C=corner(b,1,-1),D=corner(b,-1,-1);
 const E=corner(a,-1,1),F=corner(a,1,1),G=corner(b,1,1),H=corner(b,-1,1);
 mesh.quad(E,F,G,H,tone);mesh.quad(A,D,C,B,shade(tone,-.22));mesh.quad(A,E,H,D,shade(tone,-.15));
 mesh.quad(B,C,G,F,shade(tone,-.09));mesh.quad(D,H,G,C,shade(tone,.09));
}
function addActorWorkGear(mesh,work,p,scale,yaw){
 const arm=work.hands[1];
 if(work.tool){
  const [a,b,z]=arm,angle=work.sweep,len={axe:.40,pick:.39,hammer:.30,knife:.19,sickle:.24,shovel:.36}[work.tool];
  const ax=Math.sin(angle),by=Math.cos(angle),u=Math.sin(yaw+angle),v=-Math.cos(yaw+angle);
  const hand=p(a,b,z),head=p(a+ax*len,b+by*len,z+len*work.rise);
  const forward=[Math.cos(yaw+angle),Math.sin(yaw+angle),0];
  const edge=work.tool==='shovel'?[-forward[1],forward[0],0]:[forward[0]*work.rise,forward[1]*work.rise,-1];
  if(!addEquipmentModel(mesh,work.tool,{origin:hand,yaw,axis:head.map((v,i)=>v-hand[i]),right:edge,scale:scale*.83,fit:'hand'})){
  const shaft=work.tool==='knife'||work.tool==='sickle'?p(a+ax*len*.38,b+by*len*.38,z+len*.38*work.rise):head;
  workBeam(mesh,p(a-ax*.07,b-by*.07,z-.07*work.rise),shaft,.035,.032*scale,'#815538',u,v);
  if(work.tool==='axe'){
   const edge=p(a+ax*(len+.035)+.10*by,b+by*(len+.035)-.10*ax,z+len*work.rise+.026);
   workBeam(mesh,head,edge,.081,.085*scale,'#c3d3d0',u,v);
  }else if(work.tool==='pick'){
   const left=p(a+ax*len+by*.13,b+by*len-ax*.13,z+len*work.rise-.045);
   const right=p(a+ax*len-by*.13,b+by*len+ax*.13,z+len*work.rise-.052);
   workBeam(mesh,left,head,.06,.037*scale,'#aabbbf',-Math.cos(yaw+angle),-Math.sin(yaw+angle));
   workBeam(mesh,head,right,.052,.028*scale,'#bcccd0',-Math.cos(yaw+angle),-Math.sin(yaw+angle));
  }else if(work.tool==='hammer'){
   mesh.box(head[0],head[1],head[2]-.044*scale,.100,.172,.084*scale,'#88969c',yaw+angle);
   mesh.box(head[0],head[1],head[2]+.028*scale,.090,.156,.030*scale,'#b6c2bd',yaw+angle);
  }else if(work.tool==='shovel'){
   jewel(mesh,head[0],head[1],head[2]-.027*scale,.091,.082,.048*scale,'#a8b7b4',5,yaw+angle);
  }else{
   workBeam(mesh,shaft,head,work.tool==='sickle'?.057:.040,.033*scale,'#c7d2cb',u,v);
   if(work.tool==='sickle')workBeam(mesh,head,p(a+ax*len-by*.11,b+by*len+ax*.11,z+len*work.rise-.033),.041,.026*scale,'#c7d2cb',u,v);
  }
  }
  // A few short-lived bits at impact, batched into the same actor mesh.
  if(work.contact>.45){
   const ink=work.tool==='axe'?'#d9bf85':work.tool==='hammer'?'#e8c88e':work.tool==='sickle'?'#b0ab5d':'#ae9f7b';
   for(const d of [-1,1]){
    const q=p(a+d*.072,b+by*len+.049,z+len*work.rise+.075+d*.024);
    mesh.box(...q,.035,.037,.042*scale,ink,yaw+d);
   }
  }
 }
 if(work.extraCare)addActorWorkGear(mesh,{...work,...work.extraCare,extraCare:null,tool:null,container:null},p,scale,yaw);
 if(!work.cargo||!work.bundle||work.weight<.035)return;
 const [a,b,z]=work.bundle,[x,y,up]=p(a,b,z),[tone,trim]=workCargoInk[work.cargo],size=Math.max(.24,work.weight);
 const box=(a,b,z,w,d,t,color,angle=0)=>{
  const q=p(a*size,b*size,z*size);mesh.box(q[0],q[1],q[2],w*size,d*size,t*size*scale,color,yaw+angle);
 };
 const gem=(a,b,z,r,d,t,color)=>{
  const q=p(a*size,b*size,z*size);jewel(mesh,q[0],q[1],q[2],r*size,d*size,t*size*scale,color,6,yaw);
 };
 // The center is anchored to the interpolating hands, not a marker above the actor.
 const at=(d,f,z,w,h,t,color,angle=0)=>box(a/size+d,b/size+f,work.bundle[2]/size+z,w,h,t,color,angle);
 const chunk=(d,f,z,r,h,t,color)=>gem(a/size+d,b/size+f,work.bundle[2]/size+z,r,h,t,color);
 if(work.care==='furn_bowl'){
  prism(mesh,x,y,up-.038*scale*size,.087*size,.075*size,.145*size,.119*size,.10*size*scale,'#aa7541',8,yaw,'#795232');
  chunk(0,0,.048,.119,.093,.015,'#c99657');
 }else if(work.care==='shears'){
  at(0,-.07,.02,.27,.052,.047,'#9faeb3',.32);
  at(0,.07,.04,.27,.052,.047,'#c4cfd0',-.32);
  at(-.10,-.05,.046,.11,.055,.054,'#5a4a3e');
  at(-.10,.05,.039,.11,.055,.054,'#5a4a3e');
 }else if(work.care==='rag'){
  at(.019,0,.007,.26,.186,.065,'#d6c7a4',.24);
  at(-.014,.010,.061,.19,.15,.051,'#e7dac0',.11);
 }else if(work.care==='grain'){
  for(const d of [-1,0,1])at(d*.058,.01,.038+d*.011,.23,.040,.045,d===0?'#e4c070':'#bc9150',d*.21);
 }else if(work.care==='compost'){
  chunk(-.04,.031,.028,.13,.10,.071,'#5b4732');
  chunk(.081,-.026,.042,.102,.079,.056,'#876345');
 }else if(work.care==='blackberry'||work.care==='huckleberry'||work.care==='salmonberry'||work.care==='serviceberry'){
  const berry=work.care==='salmonberry'?'#c96e45':work.care==='blackberry'?'#544568':work.care==='huckleberry'?'#788ac2':'#a15098';
  chunk(0,0,-.008,.12,.096,.048,'#648548');
  for(const i of [-1,0,1])chunk(i*.089,.02*Math.abs(i),.038,.053,.052,.052,berry);
 }else if(work.cargo==='wood'){
  for(const [depth,height] of workLogStack(work.logQty)){
   const point=(end,index)=>{
    const t=index*Math.PI/4;
    return p(a+end*.215*size,b+(depth+Math.cos(t)*.048)*size,z+(height+Math.sin(t)*.048)*size);
   };
   const left=p(a-.215*size,b+depth*size,z+height*size),right=p(a+.215*size,b+depth*size,z+height*size);
   for(let i=0;i<8;i++){
    const l=point(-1,i),l2=point(-1,i+1),r=point(1,i),r2=point(1,i+1),bark=i%2?tone:'#986747';
    mesh.tri(l,l2,r2,bark);mesh.tri(l,r2,r,bark);mesh.tri(left,l2,l,trim);mesh.tri(right,r,r2,trim);
   }
  }
 }else if(work.cargo==='planks'){
  for(let i=-1;i<=1;i++){
   const offset=i*.071,angle=Math.PI/2+i*.093;
   at(offset,0,-.045+Math.abs(i)*.024,.30,.051,.056,tone,angle);
   at(offset,.125,-.037+Math.abs(i)*.024,.051,.021,.054,trim);
  }
 }else if(work.cargo==='water'||work.cargo==='dirtBucket'){
  const bucket=work.container===(work.cargo==='water'?'bucket':'dirtBucket');
  if(bucket){
   prism(mesh,x,y,up-.09*scale*size,.074*size,.067*size,.107*size,.092*size,.14*size*scale,'#956d47',8,yaw,work.cargo==='water'?'#76c6d4':'#895d3d');
   at(0,0,.012,.21,.195,.028,tone);
   at(0,0,.041,.166,.154,.012,trim);
  }else if(work.cargo==='water'){
   // Bare-hand scooping has a little water in the cupped hands, no vessel.
   chunk(0,0,.007,.065,.047,.023,tone);
   chunk(.028,0,.027,.028,.025,.014,trim);
  }else chunk(0,0,-.008,.071,.048,.052,tone);
  if(work.contact>.29)for(const d of [-1,1]){
   const q=p(a+d*.115,b+.11,z+d*.035);
   mesh.box(...q,.037,.04,.042*scale,trim,yaw);
  }
 }else if(work.cargo==='stone'){
  chunk(-.052,.014,-.07,.089,.072,.156,tone);
  chunk(.060,-.031,-.05,.091,.076,.128,trim);
 }else if(work.cargo==='fiber'){
  for(let i=-2;i<=2;i++)at(i*.026,i*.007,-.036,.021,.28,.028,i%2?trim:tone,i*.15);
  at(0,0,.003,.150,.032,.028,'#83613d');
 }else if(work.cargo==='forage'){
  at(0,0,-.055,.20,.15,.055,'#9b704b');
  for(let i=-1;i<=1;i++)chunk(i*.054,i===0?.033:-.023,-.012,.040,.034,.057,i===0?tone:trim);
 }else if(work.cargo==='meat'){
  chunk(0,0,-.05,.113,.08,.123,tone);
  at(0,0,.031,.142,.027,.024,trim,.2);
 }else{
  chunk(0,0,-.085,.126,.091,.175,tone);
  at(0,0,.073,.090,.092,.028,trim);
 }
}
function addCarvedIceModel(mesh,x,y,z,radius=.245,thickness=.145,yaw=0){
 const rim=Array.from({length:6},(_,i)=>{
  const a=i*Math.PI/3+yaw;
  return [x+Math.cos(a)*radius,y+Math.sin(a)*radius,z];
 });
 const top=rim.map(p=>[p[0],p[1],z+thickness]);
 for(let i=0;i<6;i++){
  const j=(i+1)%6;
  mesh.quad(rim[i],rim[j],top[j],top[i],['#528ea5','#82bdcb','#76aec4','#477f9f','#68b0c5','#619cb3'][i]);
  mesh.tri([x,y,z+thickness],top[i],top[j],i%2?'#d4eef3':'#b9dbeb');
 }
}
function clothedChest(mesh,p,lean,profile,color){
 // Use the same garment color across the chest. Two shallow rounded panels
 // taper into the torso, so nothing floats or resembles exposed skin.
 const panels=[];
 for(const side of [-1,1]){
  const rise=profile[side<0?0:1],center=side*.083;
  const rim=rings[8].map(([c,s])=>p(center+c*.097,.105+lean*.72,.554+s*.085));
  const mid=rings[8].map(([c,s])=>p(center+c*.056,.119+lean*.72+rise*.65,.554+s*.049));
  const peak=p(center,.124+lean*.72+rise,.555);
  panels.push(...rim.map((v,i)=>{const j=(i+1)%rim.length;return [v,rim[j],mid[j],mid[i],peak];}));
 }
 for(const [a,b,c,d,e] of panels){mesh.quad(a,b,c,d,color);mesh.tri(d,c,e,color);}
}
function humanBeard(joint,box,style,tone,lean,width,rise,detail){
 if(!style||style==='none')return;
 const trim=shade(tone,-.09),t=(a,b,z,w,d,h,c=tone,turn=0)=>box(a*width,b+lean,z+rise,w*width,d,h,c,turn);
 if(style==='handlebar'){
  for(const side of [-1,1]){
   t(side*.034,.128,.781,.068,.025,.019,trim,side*.20);
   t(side*.068,.126,.792,.017,.026,.034,tone,side*.31);
  }
  return;
 }
 if(style==='chinstrap'||style==='muttonchops'){
  for(const side of [-1,1])t(side*.069,.082,.747,.043,.064,style==='chinstrap'?.037:.076,trim,side*.24);
  if(style==='chinstrap')t(0,.106,.745,.116,.026,.022,tone);
  return;
 }
 if(style==='forked'){
  t(0,.103,.724,.117,.058,.078,trim);
  for(const side of [-1,1]){
   t(side*.036,.090,.651,.051,.064,.118,tone,side*.16);
   if(detail)t(side*.037,.104,.674,.045,.045,.017,'#ad9056');
  }
  return;
 }
 if(style==='squared'){
  t(0,.099,.697,.133,.069,.120,tone);
  if(detail)for(const side of [-1,1])t(side*.067,.073,.752,.041,.07,.052,trim,side*.06);
  return;
 }
 if(style==='mustache'||style==='goatee'){
  for(const a of [-1,1])t(a*.024,.125,.784,.053,.020,.016,tone,a*.13);
  if(style==='goatee')joint(0,.096+lean,.711+rise,.030,.028*width,.029,.036*width,.076,trim,5);
  return;
 }
 if(style==='stubble'){
  t(0,.099,.751,.119,.034,.036,shade(tone,.20));
  if(detail)for(const a of [-1,1])t(a*.067,.069,.769,.040,.068,.047,shade(tone,.17));
  return;
 }
 const full=style==='full'||style==='braided',braid=style==='braided';
 joint(0,.087+lean,(full?.670:.728)+rise,.042,(full?.054:.061)*width,.052,.075*width,full?.129:.067,tone,detail?7:5);
 if(detail)for(const a of [-1,1])t(a*.060,.077,.756,full?.050:.035,.067,full?.065:.045,trim,a*.16);
 if(braid){
  joint(0,.094+lean,.598+rise,.023,.030*width,.040,.038*width,.106,tone,5);
  t(0,.099,.623,.067,.052,.015,'#ba9a60');
 }
}
// A prone humanoid retains the exact same authored meshes, clothing and
// proportions. Rotate the generated geometry rigidly around the body's
// side axis, then translate the lowest point to the terrain. No squashed
// proxy or body rescaling. Prone actors are bounded combat-status cases.
function addProneActor(mesh,o,h,time,combatTime,seed,detail,swim=false){
 const rows=[];let low=Infinity;
 const yaw=actorForward(o),fx=Math.cos(yaw),fy=Math.sin(yaw),sx=-fy,sy=fx;
 const pose=v=>{const dx=v[0]-o.x,dy=v[1]-o.y,side=dx*sx+dy*sy,fore=dx*fx+dy*fy,z=v[2]-h;
  const p=[o.x+side*sx+(z-.42)*fx,o.y+side*sy+(z-.42)*fy,h-fore];low=Math.min(low,p[2]);return p;};
 const m={
  tri(a,b,c,color,opacity=1){rows.push([pose(a),pose(b),pose(c),color,opacity]);},
  quad(a,b,c,d,color){this.tri(a,b,c,color);this.tri(a,c,d,color);},
  box(x,y,z,w,d,height,color,turn=0){
   if(!(w>0&&d>0&&height>0))return;const c=Math.cos(turn),s=Math.sin(turn);
   const q=(a,b,z)=>[x+a*c-b*s,y+a*s+b*c,z],a=q(-w/2,-d/2,z),b=q(w/2,-d/2,z),c0=q(w/2,d/2,z),d0=q(-w/2,d/2,z);
   const top=[a,b,c0,d0].map(v=>[v[0],v[1],v[2]+height]),bottom=[a,b,c0,d0];
   this.quad(...top,color);for(let i=0;i<4;i++)this.quad(bottom[i],bottom[(i+1)%4],top[(i+1)%4],top[i],color);
  }
 };
 const copy={...o,subclassSwimPose:false,elementalStatuses:{...o.elementalStatuses,prone:null},stride:swim?o.stride:0,seatPose:null,footPlacement:null,wickHexUntil:0};
 addActorModel(m,copy,h,time,combatTime,seed,detail);
 const lift=Number.isFinite(low)?h+.012-low+(swim?.025*Math.sin(time*5):0):0;
 for(const [a,b,c,color,opacity] of rows)mesh.tri([a[0],a[1],a[2]+lift],[b[0],b[1],b[2]+lift],[c[0],c[1],c[2]+lift],color,opacity);
}
export function addActorModel(mesh,o,h,time=0,combatTime=time,seed=0,detail=true){
 if(o.subclassBodyScale===.65&&o.subclassBodyScaleUntil>combatTime&&o.hp>0){
  const start=mesh.used??mesh.values.length;
  addActorModel(mesh,{...o,subclassBodyScale:1,...(o.arrowReleaseVisual?{arrowReleaseVisual:a=>o.arrowReleaseVisual({...a,tip:[o.x+(a.tip[0]-o.x)*.65,o.y+(a.tip[1]-o.y)*.65,h+(a.tip[2]-h)*.65],length:a.length*.65})}:null)},h,time,combatTime,seed,detail);
  const end=mesh.used??mesh.values.length,range=mesh.exactRange?.(start,end),values=range??mesh.values,first=range?0:start,limit=range?end-start:end;
  for(let i=first;i<limit;i+=6){values[i]=o.x+(values[i]-o.x)*.65;values[i+1]=o.y+(values[i+1]-o.y)*.65;values[i+2]=h+(values[i+2]-h)*.65;}if(range)mesh.updateRange(start,range);return;
 }

 if(o.subclassHarnessPlateUntil>combatTime&&o.hp>0&&!o.dead&&!o.rescue&&!o.elementalStatuses?.prone){const f=facets(mesh,frame(o.x,o.y,h,actorForward(o)));for(let i=0;i<4;i++){const z=.61+i*.12;for(const side of [-1,1]){f.rod([.23,0,z],[.16,side*.24,z],.035,.035,'#dfd1ac',5);f.rod([.16,side*.24,z],[-.16,side*.19,z+.02],.032,.032,'#d4c59f',5);}}f.rod([.23,0,.57],[.23,0,1.02],.047,.047,'#e4d8b8',5);}
 if(o.subclassGlassShellUntil>combatTime&&o.subclassGlassShellHP>0&&o.hp>0&&!o.dead){
  for(let i=0;i<6;i++){const a=Math.PI*2*i/6,b=a+.68,pa=[o.x+.39*Math.cos(a),o.y+.39*Math.sin(a),h+.22],pb=[o.x+.39*Math.cos(b),o.y+.39*Math.sin(b),h+.22],pc=[o.x+.32*Math.cos(b),o.y+.32*Math.sin(b),h+1.25],pd=[o.x+.32*Math.cos(a),o.y+.32*Math.sin(a),h+1.25];mesh.tri(pa,pb,pc,'#bcebf5',.25);mesh.tri(pa,pc,pd,'#85cfe5',.18);}
 }
 if(o.wickHexUntil>combatTime&&o.hp>0&&!o.dead){
  const a=time*4+idNumber(o.id)%11,jx=o.x+Math.cos(a)*.34,jy=o.y+Math.sin(a)*.34,z=h+.77+.07*Math.sin(a*1.7);
  jewel(mesh,jx,jy,z,.046,.046,.086,'#65e0dd',5,a);
  jewel(mesh,jx,jy,z+.09,.024,.024,.041,'#d3ffff',5,a);
 }
 const crowd=detail==='crowd',tactical=detail==='tactical';if(crowd)detail=false;
 const beast=wildType(o);if(beast){addBeastModel(mesh,o,h,beast,time,combatTime);return;}
 if(o.hp>0&&!o.dead&&!o.rescue&&!o.rest&&o.elementalStatuses?.prone?.until>combatTime){addProneActor(mesh,o,h,time,combatTime,seed,detail);return;}
 if(o.hp>0&&!o.dead&&!o.rescue&&!o.rest&&o.subclassSwimPose){addProneActor(mesh,o,h,time,combatTime,seed,detail,true);return;}
 const cue=o.presentation?o.presentation.cue:o.combatCue,clock=attackAnimationClock(cue,o.presentation?.time??combatTime);
 const active=cue&&clock>=cue.start-.03&&clock<cue.end,kick=kickMotion(cue,clock);
 const guard=o.guardHeld||(o.guardUntil??0)>combatTime;
 const channel=o.elementalVisual??o.elementalChannel, release=o.elementalRelease;
 const work=!active&&!guard&&!channel&&!release?sampleActorWork(o,o.presentation?.time??combatTime):null;
 const mounted=Number.isFinite(o.mountYaw);
 const ridingSwing=mounted&&active&&cue.kind==='melee';
 const x=o.x,y=o.y,num=idNumber(o.succeededAdvisor??(o.life?(o.id+':life:'+o.life):o.id??o.name)),yaw=work?.aim??(kick?Math.atan2(cue.y,cue.x):ridingSwing?meleeVisualHeading(o,cue,clock):actorForward(o));
 const sideX=-Math.sin(yaw),sideY=Math.cos(yaw),faceX=Math.cos(yaw),faceY=Math.sin(yaw);
 const role=o.role,monster=!!(o.creature||o.hostileForm||o.warKind||o.dead),watch=!!(o.watch||o.unit);
 const morphology=monster?hostileBodyArt(o):null,regalia=monster?chieftainArt(o):null;
 const orc=morphology?.kind==='Orc',smallKin=morphology?.kind==='Goblin',hob=morphology?.kind==='Hobgoblin';
 const ogre=monster&&(orc||morphology?.kind==='Ogre'||morphology?.kind==='Stone Giant'||!o.warKind&&(o.tier>=3||/ogre/i.test(o.creature??''))),wight=monster&&!ogre&&!morphology&&!o.warKind&&(o.tier===2||/wight/i.test(o.creature??''));
 const {look,visual,fit,adult}=!monster?humanVisual(o,seed):{};
 const skinColor=visual?.skin??skin[num%skin.length];
 const eligibleRig=(detail===true||o.sneaking)&&look&&!o.ghost&&!tactical;
 if(eligibleRig&&!wayfarerCharactersReady())loadWayfarerCharacters();
 const useRig=eligibleRig&&wayfarerCharactersReady();
 const goblin=monster&&!ogre&&!wight,scale=(o.child?.66:morphology?.height??(ogre?1.37:goblin?.79:1))*(visual?.height??1)*(o.sneaking&&!useRig?.69:1)*foundationBodyScale(o);
 const build=visual?(o.child?.75:1)*visual.shoulder:(o.child?.75:morphology?.width??(ogre?1.23:goblin?.94:.89+(num%7)*.035))*(regalia?.width??1);
 const waist=visual?visual.waist/visual.shoulder:1,hips=waist*(visual?.presentation==='female'?1.06:1);
 const leather=o.armor==='leathers',robe=o.armor==='robes',plate=o.armor==='armor';
 const hue=o.ghost?'#91c2cf':regalia?.cloth??o.factionColor??(monster?(morphology?.body??(ogre?'#786751':wight?'#565889':'#806845')):role===2?'#bd713f':role?'#428878':watch?'#49647c':cloth[num%cloth.length]),hairColor=visual?.hair??hair[(num>>>5)%hair.length];
 const runSpeed=smallKin?minmax((o.stride??0)*5,0,1):0;
 let rush=smallKin?minmax(((o.stride??0)-.36)*3.7,0,1):0;
 const motionState=o.footPlacement?.state;
 const hunchGoal=smallKin&&!work&&!guard&&!active&&!channel&&!release?runSpeed:0;
 let hunch=hunchGoal;
 if(smallKin&&motionState){
  const dt=minmax(motionState.time-(motionState.gaitAt??motionState.time-1/60),0,.1);
  hunch=(motionState.hunch??0)+(hunchGoal-(motionState.hunch??0))*(1-Math.exp(-dt*13));
  rush=(motionState.rush??0)+(rush-(motionState.rush??0))*(1-Math.exp(-dt*7));
  motionState.gaitAt=motionState.time;motionState.hunch=hunch;motionState.rush=rush;
 }
 const size=smallKin?scale:1;
 const sx=(a,b)=>x+(sideX*a*build+faceX*b)*size,sy=(a,b)=>y+(sideY*a*build+faceY*b)*size;
 const bend=work?.bend??0,workHands=[];
 const sitting=!active&&!guard&&!work&&Number.isFinite(o.seatPose)&&o.seatPose>0;
 const sit=(sitting?Math.min(.47,o.seatPose):0)/scale,seatDrop=.39-sit;
 const bodyDrop=z=>sitting?(z>=.39?seatDrop:0):z<.425?0:bend*Math.min(.25,(z-.425)*.44);
 const reach=(a,b,z)=>[sx(a,b),sy(a,b),h+z*scale];
 // The short hind legs gather below the pelvis while the forearms
 // bear weight. Keep the cadence fixed through the transition to gallop.
 const traits=motionTraits(o),sprint=traits.run,force=traits.effort;
 const boundRate=2.14*traits.tempo*HUMANOID_GAIT_RATE,runCycle=(o.gait??0)*boundRate+traits.seed;
 // Gather both hind feet for one bound every few strides. A continuous
 // envelope keeps the supporting foot fixed as the next pair lines up.
 const gather=smallKin?minmax((Math.cos(runCycle*.153+traits.seed)-.827)/.136,0,1):0;
 const split=.5-rush*(.21+.29*gather);
 const hop=Math.sin(runCycle*2+split*Math.PI*2-1.15);
 // Keep both sides of a biped on the same clock as its shoulders.
 // The four-limb scurry and animal gait planners have separate timing.
 const kinRate=(smallKin?1.33:1.26)*traits.tempo*HUMANOID_GAIT_RATE;
 const kinCycle=(o.gait??0)*kinRate+(orc?traits.seed:0),effort=Math.min(1,(o.stride??0)*2.6);
 const kinLift=monster&&!smallKin&&!sitting?effort*force*(-.021-.014*Math.cos(2*kinCycle-.56)-.012*sprint*Math.sin(2*kinCycle-.19)):0;
 const shoulderRoll=monster&&!smallKin&&!work&&!active?effort*(.053+.107*sprint)*force*Math.cos(kinCycle-.18):0;
 const bodyPitch=hunch*(.79+.21*rush+.109*rush*force*Math.cos(runCycle+split*Math.PI));
 const bodyRise=hunch*(-.093-.019*rush+rush*force*(.027+.042*hop+.028*gather*hop+.015*Math.cos(runCycle))+.017*(1-rush)*Math.sin(2*runCycle));
 const bodyPoint=(a,b,z)=>{
  const y=z-.405;
  const head=Math.max(0,z-.71);
  return reach(a,b+Math.sin(bodyPitch)*y-head*.61*hunch+Math.max(0,y)*strikeTurn*a*3,
   z-bodyDrop(z)+bodyRise+(Math.cos(bodyPitch)-1)*y+head*.31*hunch);
 };
 let strikeTurn=0;
 const p=smallKin?bodyPoint:(a,b,z)=>{
  const upper=monster&&!sitting?Math.max(0,z-.36):0;
  return reach(a+upper*.043*effort*Math.sin(kinCycle),
   b+shoulderRoll*a+upper*(sprint*.245*force+strikeTurn*a*3),
   z-bodyDrop(z)+kinLift-upper*sprint*.074);
 };
 const box=(a,b,z,w,d,t,color,turn=0)=>mesh.box(...p(a,b,z),d*size,w*build*size,t*scale,color,yaw+turn);
 const joint=(a,b,z,rx,ry,rx2,ry2,t,color,n=6)=>prism(mesh,...p(a,b,z),rx*size,ry*build*size,rx2*size,ry2*build*size,t*scale,color,crowd?Math.max(4,n-2):n,yaw);
 if(o.rescue||o.subclassRopePassenger){
  const carried=o.subclassRopePassenger||o.rescue?.state==='carried',resting=o.rescue?.state==='resting';
  const z=carried?.58:resting?.22:.04,turn=carried?Math.PI/2:.35;
  const color=resting?'#577d70':o.rescue?.state==='downed'?shade(hue,-.15):'#aa8960';
  mesh.box(x,y,h+z,.65,.31,.11,color,yaw+turn);
  const off=.34,ax=yaw+turn;
  jewel(mesh,x+Math.cos(ax)*off,y+Math.sin(ax)*off,h+z+.04,.093,.093,.13,skinColor,6,ax);
  return;
 }
 if(o.rest?.settled&&o.hp>0){
  box(0,0,.21,.30,.59,.105,'#866f65');
  jewel(mesh,sx(0,-.30),sy(0,-.30),h+.24,.093,.093,.13,skinColor,6,yaw);
  return;
 }
 if(o.hp<=0||o.dead){
  box(0,0,.025,.37,.68,.115,shade(hue,-.16),.56);
  jewel(mesh,sx(0,.34),sy(0,.34),h+.01,.10,.095,.18,monster?'#8b8c62':skinColor,6,yaw);
  return;
 }
 const rawPhase=o.gait??0,phase=rawPhase*HUMANOID_GAIT_RATE,span=(o.stride??0)*.055*HUMANOID_VISUAL_REACH;
 const axes=realmStrideAxes(o.gaitX??faceX,o.gaitY??faceY,faceX,faceY),steps=[-.105*hips,.105*hips];
 // A compact world mesh for small upright humanoids seen directly from
 // above. Preserve gait, facing, colors, lit gear and full active combat
 // poses. Close orthographic views, portraits and beasts use their normal art.
 if(detail==='tactical'){
  if(!smallKin&&!active&&!work&&!sitting&&!o.ghost&&!channel&&!release&&!guard){
   const boot=regalia?.boot??'#494242',face=regalia?.skin??morphology?.skin??skinColor;
   for(const [i,a] of steps.entries()){
    const stride=Math.sin(phase+i*Math.PI)*span;
    box(a+stride*axes.side,stride*axes.fore,.03,.113,.17,.35,boot);
   }
   box(0,0,.32,.33,.22,.35,plate?'#8592a0':leather?'#855c44':robe?'#655187':hue);
   for(const a of [-1,1])box(a*.20,guard?.07:0,.40,.08,.13,.24,shade(hue,-.07));
   box(0,.027,.68,.17,.166,.205,plate?'#9aabb8':face);
   box(0,.101,.811,.10,.057,.031,plate?'#b2c0ca':shade(face,.16));
   const kit=actorEquipment(o,combatTime);
   if(kit.main&&!isPortableLightKind(kit.main)||kit.off&&!isPortableLightKind(kit.off)){
    const a=kit.weaponSide==='off'?-.23:.23;
    const ink=kit.main==='bow'||kit.main==='crossbow'?'#a98658':/wand|staff|book|grimoire/i.test(kit.main??'')?'#8894bb':'#b9bdc0';
    box(a,.12,guard?.60:.49,.042,.34,.035,ink,guard?.95:.14);
   }
   if(kit.beltLight){
    const a=.165;
    drawBeltLight(mesh,kit.beltLight,{contact:p(a,0,.405),out:[sideX*build,sideY*build,0],up:[0,0,1],forward:[faceX,faceY,0]},yaw,scale*.60,kit.lit,false);
   }
   if(kit.light?.mode==='hand')addEquipmentModel(mesh,kit.light.kind,{origin:p(-.23,.12,.49),yaw,scale:scale*.70,detail:false,lit:kit.lit});
   return;
  }
  detail=false;
 }
 const rate=1.34*(o.child?1.5:1)*(1+.23*axes.side**2)*HUMANOID_GAIT_RATE;
 const strideAngle=motionState?.phase!=null?motionState.phase+Math.max(0,rawPhase-motionState.previousGait)*rate:rawPhase*rate+Math.PI*.44;
 const gait=monster?(.084+.077*sprint)*force*effort*Math.cos(kinCycle-.18)*axes.fore:
  .066*effort*Math.cos(strideAngle-.18)*axes.fore;
 const boot=regalia?.boot??(monster?'#4c442f':'#494242'),pants=o.armor==='armor'?'#78838e':shade(hue,-.36);
 const face=regalia?.skin??morphology?.skin??(ogre?'#9a9463':wight?'#c0c5bc':goblin?'#849d4f':skinColor);
 if(crowd&&look&&!monster&&!active&&!guard&&!work&&!sitting&&!o.ghost&&!channel&&!release&&!o.sneaking){
  const kit=actorEquipment(o,combatTime);
  if(!kit.main&&!kit.off&&!kit.back&&!kit.pack&&!kit.beltLight&&!Object.keys(kit.wornCargo??{}).length&&!kit.lit&&!o.armor){
   townsfolk(mesh,p,steps,phase,span,axes,visual.presentation==='female',hue,hairColor,face);return;
  }
 }

 if(!useRig&&!smallKin)for(let i=0;i<2;i++){
  const a=steps[i],cycle=phase+i*Math.PI,swing=span*Math.sin(cycle);
  if(kick&&i===0){const root=p(a*.77,0,.365),foot=p(a*.88,.09*kick.lift+.34*kick.extend,.17*kick.lift+.12*kick.extend);drawJointedLeg(mesh,root,foot,.198*scale,.188*scale,[faceX,faceY,0],.112*scale,pants,.044*scale,1,boot);continue;}
  const fore=swing*axes.fore,side=swing*axes.side,raise=Math.max(0,Math.cos(cycle))*span*.38;
  if(sitting){
   box(a,.225,Math.max(0,sit-.28),.116,.158,.09,boot);
   joint(a,.205,Math.max(0,sit-.20),.060,.061,.056,.056,.21,pants,5);
   box(a,.095,sit-.005,.125,.27,.105,pants);
  }else if(o.footPlacement||morphology||wight){
   const root=p(a*.77,0,.365),[nx,ny]=p(a*.88,.012,0);
   const foot=creatureFoot(o,i,[x,y,h],[nx,ny],{offset:i*.5,scale,length:(.116+.037*sprint)*HUMANOID_VISUAL_REACH,lift:.049+.084*sprint*force,stance:Math.min(.51-.19*sprint,.26*scale*kinRate*8/(Math.PI*2)),cadence:kinRate,phaseOffset:orc?traits.seed:0,extension:.028*sprint,biped:true});
   if(morphology||wight)kinLimb(mesh,root,foot,.198*scale,.188*scale,[faceX,faceY,0],.112*scale,pants,.044*scale,boot);
   else drawJointedLeg(mesh,root,foot,.198*scale,.188*scale,[faceX,faceY,0],.112*scale,pants,.044*scale,1,boot);
  }else{
   box(a+side,fore+.017,raise,.119,.17,.105,boot);
   joint(a+side*.7,fore*.7,.08+raise*.68,.067,.069,.062,.061,.31,pants,5);
  }
 }

 const kit=actorEquipment(o,combatTime),side=[sideX,sideY,0];
 const goblinFoot=(index,a,b,offset,lead,lift)=>{
  const neutral=reach(a,b,0).slice(0,2);
  return creatureFoot(o,index,[x,y,h],neutral,{offset,scale,length:lead,lift,stance:.61-.32*rush,cadence:boundRate,phaseOffset:traits.seed,extension:.063*rush});
 };
 const goblinHands=[null,null],kinHands=[null,null];
 if(smallKin){
  for(const [i,a] of [-1,1].entries()){
   const phase=i*split;
   const root=p(a*.127,-.025,.398);
   const foot=goblinFoot(i,a*.143,-.012-.055*hunch,phase,.146+.079*rush,(.067+(.1+.043*gather)*rush)*force);
   kinLimb(mesh,root,foot,.226*scale,.207*scale,[faceX,faceY,.14],.115*scale,pants,.067*scale,boot);
  }
 }
 const leftBow=kit.main==='bow'&&!kit.off&&visual?.presentation==='female';
 const activeSide=active&&cue.propItem?(kit.off===cue.propItem&&kit.main!==cue.propItem?-1:1):kit.weaponSide==='off'||leftBow?-1:1;
 const swing=active&&cue.kind==='melee'&&!cue.kick;
 const direction=swing?meleeVisualHeading(o,cue,clock)-yaw:0;
 const combo=swing?meleeComboPose(cue,clock):null;
 const chain=combo&&cue.style?combo:null;
 const strikeEnd=swing?(cue.contactEnd??cue.impact+.125):0;
 const prepare=swing?minmax((clock-cue.start)/Math.max(.001,cue.impact-cue.start),0,1):0;
 const contact=combo?combo.cut:swing?minmax((clock-cue.impact)/Math.max(.001,strikeEnd-cue.impact),0,1):0;
 const settle=swing?minmax((clock-strikeEnd)/Math.max(.001,cue.end-strikeEnd),0,1):0;
 const angle=guard?direction+1.36:combo?(direction+combo.phase)*activeSide:direction+(swing&&clock<cue.impact?ratio(prepare,.38,1.08):ratio(settle,ratio(contact,1.08,-1.08),.32));
 const dx=Math.sin(angle),dy=Math.cos(angle);
 const handA=swing||guard?dx*(guard?.13:.22):.282,handB=swing||guard?(guard?.30:.12+dy*.22):.032;
 const handH=active&&cue.ankleStab?ratio(settle,.73+.08*Math.sin(contact*Math.PI),.53):guard?.58:swing?ratio(settle,ratio(contact,.66,.50),.51):.46;
 // Shift the upper body into the actual contact phase while the feet stay
 // planted. Bows and implements brace from the same cue, not a second clock.
 const bowDraw=active&&cue.kind==='ranged',casting=active&&['magic','heal','shield'].includes(cue.kind);
 const charge=(bowDraw||casting)?minmax((clock-cue.start)/Math.max(.001,cue.impact-cue.start),0,1):0;
 const lean=kick?-.08*kick.extend:work?bend*.24:chain?
  chain.blend*((chain.stab?.18:orc?.15:smallKin?.165:.115)*chain.drive*chain.weight-.04*(1-chain.drive)):swing?clock<cue.impact?-.045*prepare:.12*Math.sin(contact*Math.PI*.75)*(1-settle):guard?.045:-.035*charge;
 const twoHands=!work&&!kit.off&&realmTwoHanded(kit.main),supporting=twoHands&&kit.main!=='bucket'&&kit.main!=='dirtBucket';
 const holdActive=guard||active;
 let aa=activeSide*(holdActive?(swing||guard?handA:.22-charge*.11):.249);
 let bb=holdActive?(swing||guard?handB:bowDraw?.25-charge*.15:.19):(monster?-activeSide:1)*gait*.80;
 let hh=holdActive?(swing||guard?handH:.53+charge*.1):.448;
 const weapon=chain&&monster&&cue.style.item!==undefined?cue.style.item:(activeSide<0&&!leftBow?kit.off:kit.main)??(!(role>=2)&&monster&&!regalia&&!o.earnedKit?(orc&&o.tier!==3?'greatclub':ogre?(swing?'greatclub':'wand'):wight?'bow':'axe'):null);
 const crossbow=weapon==='crossbow'||weapon==='ballista';
 const magicPose=Boolean(channel||release||casting),tip=crossbow||weapon==='book'&&magicPose;
 const swordGuard=weapon==='sword'&&kit.off==='woodShield'&&!work;
 const ranged=weapon==='bow'||crossbow;
 const rangedIdle=!holdActive&&!work&&!magicPose&&ranged;
 const female=visual?.presentation==='female'||(monster&&o.gender==='female');
 // Hands and weapon share the rest offset. During an attack all converge to the aim pose.
 const posture=({Goblin:[.031,-.052,-.23],Orc:[.023,.024,.12],Hobgoblin:[-.024,.052,-.15],
  Bugbear:[.028,-.019,.22],Ogre:[.044,-.025,.17],'Stone Giant':[.018,.044,.18],Wight:[-.018,.057,-.17]})[morphology?.kind??(wight?'Wight':o.race)]??[0,0,0];
 const kinReach=morphology?minmax((morphology.height??1)-1,-.23,.38):0;
 const smooth=u=>{u=minmax(u,0,1);return u*u*(3-2*u);};
 const guardBlend=swordGuard?1-(swing?smooth(prepare)*(1-smooth(settle)):0):0;
 const shieldReady=kit.off==='woodShield'&&(guard||swordGuard);
 const clearance=swordGuard?1-guardBlend:0;
 // Carry the sword above the rim while the shield arm yields outward.
 const shieldHand=[-.146-.042*clearance,.294-.045*clearance,.531-.10*clearance];
 aa=ratio(guardBlend,aa,.18);
 bb=ratio(guardBlend,bb,.17);
 hh=ratio(guardBlend,hh,.55)+clearance*(.17+.084*contact);
 let freeHand=null, freePalm=null, magicAxis=null,focus=0,castDrive=0;
 const staffFocus=weapon==='spellstaff'&&useRig&&supporting&&magicPose;
 const rangedBlend=rangedIdle?1:bowDraw?1-smooth(charge)*(1-smooth((clock-cue.impact)/Math.max(.001,cue.end-cue.impact))):0;
 if(rangedBlend){
  const carrySide=(leftBow?.032:female?.12:.262)+kinReach*.16+posture[0];
  aa=ratio(rangedBlend,aa,activeSide*carrySide);
  bb=ratio(rangedBlend,bb,crossbow?.17:leftBow?.248:female?.215:.235);
  hh=ratio(rangedBlend,hh,(female?.555:.625)+kinReach*.17+posture[1]+(crossbow?.025:leftBow?-.091:female?-.115:-.171));
 }
 if(magicPose){
  const infusing=Boolean((channel?.elements??release?.letters)?.length);
  const signature=release?.signature??cue?.spellVisual??cue?.kind;
  const releaseAge=release?(combatTime-release.at)/.19:0;
  const recovery=release?1-smooth((releaseAge-.23)/.77):
   casting?1-smooth((clock-cue.impact)/Math.max(.001,cue.end-cue.impact)):0;
  if(motionState&&channel){
   motionState.channelAt??=motionState.time;
   if(infusing)motionState.infuseAt??=motionState.time;
   else motionState.infuseAt=null;
  }
  const blend=focus=channel?(motionState?smooth((motionState.time-motionState.channelAt)/.20):1):
   release?recovery:smooth(charge)*recovery;
  const infusion=infusing?(motionState?.infuseAt!=null?smooth((motionState.time-motionState.infuseAt)/.15):1):0;
  const thrust=castDrive=release?smooth(releaseAge/.23)*recovery:casting?smooth((charge-.79)/.21)*recovery:0;
  const fizzle=signature==='fizzle',ward=['ward','shield'].includes(signature);
  const raise=['golem','light','heal'].includes(signature);
  const letters=release?.letters??[];
  const element=signature==='spell'?letters[0]:null;
  const pull=signature==='kickSoul',ember=signature==='ember'||element==='F';
  const earth=element==='E',air=element==='A',water=element==='W';
  const sweep=air?.105:water?-.045:0;
  const book=weapon==='book',wand=weapon==='wand';
  aa=activeSide*ratio(blend,staffFocus?.15:.249,book?.17:wand?.16:.24)+activeSide*sweep*thrust;
  bb=ratio(blend,staffFocus?.133:gait*.80,book?.21:.16)+thrust*(fizzle?-.045:pull?-.055:raise?.03:earth?.12:.17);
  hh=ratio(blend,staffFocus?.607:.448,book?.61:wand?.675:.645)+thrust*(raise?.12:air?.105:earth?-.075:ward?.025:fizzle?-.035:ember?.065:.035);
  freeHand=[-activeSide*ratio(blend,.248,ratio(infusion,.235,.10))+activeSide*sweep*thrust*.65,
   ratio(blend,-gait*.80,ratio(infusion,.20,.24))+thrust*(fizzle?-.045:ward?.16:pull?-.07:.09),
   ratio(blend,.425,ratio(infusion,.642,.71))+thrust*(raise?.15:air?.12:earth?-.045:ward?.065:pull?.12:.045)];
  freePalm={side:-activeSide,up:[0,-thrust,1-thrust*.83],weight:blend};
  const aimX=release?Math.cos(release.angle):casting?cue.x:faceX;
  const aimY=release?Math.sin(release.angle):casting?cue.y:faceY;
  const along=book?.32:wand?.72:.20;
  const pointing=thrust*(book||ward||raise||fizzle?.12:pull?.35:.86);
  magicAxis=[faceX*along*(1-pointing)+(aimX??faceX)*pointing,
   faceY*along*(1-pointing)+(aimY??faceY)*pointing,
   ratio(pointing,book?.82:wand?.70:1,air?.49:earth?-.29:ember?.24:.07)];
 }
 if(motionState&&!channel){
  motionState.channelAt=null;
  if(!release)motionState.infuseAt=null;
 }
 if(staffFocus){
  const carry=[faceX*.16-sideX*.81,faceY*.16-sideY*.81,.59];
  magicAxis=magicAxis.map((v,i)=>ratio(focus,carry[i],v));
 }
 if(!holdActive&&!ranged&&!work&&!magicPose&&!swordGuard&&weapon&&monster){
  aa+=activeSide*posture[0];hh+=posture[1];bb+=.058;
 }
 const long=weapon==='spellstaff'||weapon==='quarterstaff'||weapon==='greatclub';
 const sideSway=earthVisualKinds.has(weapon)?.17:0;
 const lift=guard?.09:clock<(cue?.impact??0)?.15+prepare*.22:ratio(settle,ratio(contact,.38,-.11),.27);
 const twoHandGrip=useRig&&supporting&&(!magicPose||staffFocus)?wayfarerSupportGrip(weapon):null;
 const restingTwoHandGrip=twoHandGrip&&!holdActive&&!magicPose;
 const righthandScale=o.packPose?.hand?.95:long?1:.86;
 let right=weapon==='bow'?[faceX,faceY,leftBow?-.64*rangedBlend:female?-.78*rangedBlend:-.10*rangedBlend]:side;
 const bowCarry=weapon==='bow'&&rangedBlend>0;
 const wristGrip=useRig&&(wristGripWeapons.has(weapon)||weapon==='bow')&&!work;
 const normalAxis=magicAxis??(restingTwoHandGrip&&!crossbow&&weapon!=='bow'?
  [faceX*.16-sideX*.81,faceY*.16-sideY*.81,.59]:
  swing||guard?[sideX*dx*activeSide+faceX*dy,sideY*dx*activeSide+faceY*dy,lift]:
  wristGrip&&weapon==='wand'?[faceX,faceY,casting?.20:.38]:
  wristGrip&&weapon==='sword'?[faceX*.84+sideX*.23*activeSide,faceY*.84+sideY*.23*activeSide,.34]:
  tip?[faceX,faceY,.20]:[faceX*(long?.24:.15)+sideX*sideSway,faceY*(long?.24:.15)+sideY*sideSway,1]);
 const guardAxis=[faceX*.19-sideX*.80,faceY*.19-sideY*.80,.56];
 const bowSlant=activeSide*((female?-.97:-.47)+kinReach*.45+posture[2]);
 const bowForward=female?.10:.24;
 const relaxedBow=[faceX*bowForward+sideX*bowSlant,faceY*bowForward+sideY*bowSlant,(leftBow?.26:female?.10:.79)+kinReach*.32];
 const drawingBow=weapon==='bow'&&useRig&&bowDraw;
 const afterShot=drawingBow?Math.max(0,clock-cue.impact):0;
 const draw=drawingBow?smooth(charge)*(1-smooth(afterShot/Math.max(.001,cue.end-cue.impact))):0;
 if(drawingBow){
  aa=ratio(draw,aa,activeSide*.15);
  bb=ratio(draw,bb,.36);
  hh=ratio(draw,hh,.777);
 }
 const lowReady=leftBow?rangedBlend:0;
 const supportWeight=staffFocus?1-focus:weapon==='bow'&&!leftBow?draw:1;
 let headed=normalAxis.map((v,i)=>weapon==='bow'?ratio(rangedBlend,v,relaxedBow[i]):
  ratio(guardBlend,i===2&&clearance>0?Math.max(.16,v):v,guardAxis[i]));
 // The handle follows the fist. Local +X is the cutting edge of the
 // authored axe and tracks the tangent of the descending strike.
 const kinSwing=(morphology||wight)&&!work&&!guard&&!magicPose&&
  ['axe','hatchet','hammer','greatclub','pick','sword','knife','sickle','shovel','quarterstaff','polearm'].includes(weapon);
 if(kinSwing){
  const wind=swing&&!chain?smooth(prepare):0,cut=swing&&!chain?smooth(contact):0,back=swing&&!chain?smooth(settle):0;
  const drive=wind*(1-back),power=force*(smallKin?1.08:1);
  const load=drive*(1-cut),follow=drive*cut;
  const jab=drive*Math.sin(Math.PI*cut),handBeat=gait*(1-wind+back);
  const arc=activeSide*(.19+load*.64-follow*.72+.06*traits.drift+.072*load*Math.sin((cue?.start??0)*7+traits.seed));
  const elevation=.91+.37*handBeat+load*(1.12+.094*traits.drift)-follow*1.36-jab*.19;
  const u=Math.cos(arc)*faceX+Math.sin(arc)*sideX,v=Math.cos(arc)*faceY+Math.sin(arc)*sideY;
  const sn=Math.sin(elevation),cs=Math.cos(elevation);
  headed=[cs*u,cs*v,sn];right=[sn*u,sn*v,-cs];
  strikeTurn=activeSide*(.17*follow-.19*load)*power;
  aa=activeSide*(.233+load*.085-follow*.129);
  bb=.137+.076*sprint-.56*activeSide*handBeat-load*.107+follow*.106+jab*.132;
  hh=.484+.091*sprint+.32*handBeat+load*.278-follow*.091+jab*.114;
 }
 // Use the same world-space attack bearing as the authority. The pose
 // blends from ready to chamber, through linked cuts, and back to ready.
 const brace=orc&&kinSwing&&(!kit.off||kit.off==='woodShield')&&activeSide===1;
 if(brace){
  const tilt=.52+.12*traits.drift+.065*Math.sin(kinCycle);
  headed=[-sideX*Math.cos(tilt),-sideY*Math.cos(tilt),Math.sin(tilt)];
  right=[faceX,faceY,0];aa=.076;bb=.19+.018*Math.sin(kinCycle);
  hh=.505+.028*Math.cos(kinCycle*2);
 }
 if(chain&&!ridingSwing&&!work&&!magicPose){
  const m=chain.blend,thrust=chain.drive*chain.weight;
  const pitch=chain.pitch+(smallKin?.44:orc?-.21:0)*thrust;
  const az=direction+chain.phase,cs=Math.cos(pitch),sn=Math.sin(pitch);
  const u=faceX*Math.cos(az)+sideX*Math.sin(az),v=faceY*Math.cos(az)+sideY*Math.sin(az);
  const across=Math.sin(az),knuckles=cue.style.family==='fist';
  const strikeAxis=[cs*u,cs*v,sn];
  // Tilt the edge along the sweep; roll it through the chamber
  // before changing sides rather than flipping it at a beat boundary.
  const roll=chain.centre?0:chain.dir*chain.drive*(chain.last?.61:1.15);
  const cr=Math.cos(roll),sr=Math.sin(roll);
  const edge=[sn*u*cr-v*sr,sn*v*cr+u*sr,-cs*cr];
  if(!kinSwing&&!brace){
   aa=activeSide*(swordGuard?.18:.249);bb=swordGuard?.17:-activeSide*gait*.8;hh=swordGuard?.55:.448;
   headed=swordGuard?guardAxis:weapon==='sword'?[faceX*.84+sideX*.23*activeSide,faceY*.84+sideY*.23*activeSide,.34]:[faceX*.24,faceY*.24,1];
  }
  headed=headed.map((v,j)=>ratio(m,v,strikeAxis[j]));
  right=right.map((v,j)=>ratio(m,v,edge[j]));
  strikeTurn=-m*.22*across;
  aa=ratio(m,aa,(brace?.015:activeSide*.126)+across*(brace?.103:smallKin?.22:.147));
  bb=ratio(m,bb,(brace?.143:.155)+thrust*(brace?.105:smallKin?.284:chain.stab||knuckles?.24:.168));
  hh=ratio(m,hh,(swordGuard?.722:smallKin?.566:.575)+sn*(brace?.126:.149)+.038*thrust);
  if(!kit.off&&!twoHands&&!brace){
   freeHand=[-activeSide*ratio(m,.25,.208+.068*thrust),ratio(m,gait*.8,.167-.126*thrust),ratio(m,.385,.571+.046*across)];
  }
 }
 // Keep the rider's hips astride the horse while the shoulders follow aim.
 const saddleTurn=mounted?Math.atan2(Math.sin(o.mountYaw-yaw),Math.cos(o.mountYaw-yaw)):0;
 const rideCut=ridingSwing?smooth(prepare)*(1-smooth(settle)):0;
 if(ridingSwing&&wristGrip){
  const sweep=combo?.phase??ratio(contact,-1.08,1.08);
  const down=.83+.23*Math.cos(sweep);
  const blade=[Math.cos(yaw+sweep)*Math.cos(down),Math.sin(yaw+sweep)*Math.cos(down),-Math.sin(down)];
  const start=[faceX*.66+.23*sideX*activeSide,faceY*.66+.23*sideY*activeSide,.56];
  const follow=rideCut*smooth(prepare*2-1);
  headed=blade.map((v,i)=>ratio(follow,start[i],v));
  aa=ratio(rideCut,activeSide*.22,activeSide*.119+.17*Math.sin(sweep));
  bb=ratio(rideCut,.12,.245+.099*Math.cos(sweep));
  hh=ratio(rideCut,.494,.455+.132*Math.abs(Math.sin(sweep)));
 }
 let support=null;
 if(twoHandGrip&&supportWeight>0){
  // Park the draw hand by the string with a small offset along the bow.
  const contact=twoHandGrip.map((value,i)=>ratio(lowReady,value,[-.118,-.018,.095][i]));
  const [u,v,z]=equipmentAxes(yaw,headed,right).vector(contact,righthandScale);
  support={side:activeSide,weight:supportWeight,cheek:draw,offset:[u*sideX+v*sideY,-u*faceX-v*faceY,z]};
 }
 if(work)for(const a of [-1,1]){
  const [wa,wb,wz]=work.hands[a<0?0:1],f=work.blend;
  workHands.push([ratio(f,.248*a,wa),ratio(f,a*gait*.80,wb),ratio(f,.425,wz)]);
 }
 if(work&&work.tool&&monster){
  strikeTurn=.18*work.sweep;
  if(['axe','pick','shovel'].includes(work.tool)){
   const [a,b,z]=workHands[1],dist=.117/Math.hypot(1,work.rise);
   workHands[0]=[a-dist*Math.sin(work.sweep),b-dist*Math.cos(work.sweep),z-dist*work.rise];
  }
 }
 const carriedShield=kit.wornCargo?.back?.item==='woodShield';
 const mounts=[[-.06,.076,.704],[.181,.014,.537]];
 const swordStowAxis=[0,.68,-.733];
 const transferAxis=u=>swordStowAxis.map((v,i)=>ratio(u,v,[-.80,-.19,.56][i])+(i===0?.96*Math.sin(u*Math.PI):0));
 const transfers=useRig&&!work&&!active?[-1,1].map((a,i)=>{
  const item=i?'sword':'woodShield',cue=o.equipmentTransfer?.[item];
  const held=i?kit.main===item:kit.off===item;
  if(!cue||cue.drawing!==held||!held&&!(i?kit.hip===item:carriedShield))return null;
  const elapsed=(combatTime-cue.at)/.255;
  if(elapsed<0||elapsed>=1)return null;
  const path=cue.drawing?elapsed:1-elapsed;
  const travel=smooth((path-.30)/.70),reach=smooth(path/.30),arc=Math.sin(travel*Math.PI);
  const rest=[a*.212,-a*gait*.8,.52];
  const end=i?[.18*build,-.17,.55]:[-.146*build,-.294,.531];
  const target=mounts[i].map((v,k)=>path<.30?ratio(reach,rest[k],v):ratio(travel,v,end[k]));
  target[0]+=a*(.12*arc+(path<.30?.08*Math.sin(reach*Math.PI):0));target[2]+=.085*arc;
  return {travel,target};
 }):[null,null];
 const bowMount=[-.035,kit.pack?.33:.124,.702];
 const bowMounted=useRig&&female&&kit.back==='bow';
 const bowCue=o.equipmentTransfer?.bow;
 const bowAge=bowCue?(combatTime-bowCue.at)/.255:-1;
 const bowMoving=useRig&&female&&!work&&!active&&bowAge>=0&&bowAge<1&&
  (bowCue.drawing?leftBow:bowMounted);
 const bowPath=bowMoving?(bowCue.drawing?bowAge:1-bowAge):0;
 const bowTravel=smooth((bowPath-.30)/.70);
 const bowReach=smooth(bowPath/.30),bowArc=Math.sin(bowTravel*Math.PI);
 const bowMountAxis=[.55,0,.835];
 const bowPoseAxis=bowMountAxis.map((v,i)=>ratio(bowTravel,v,[.97,-.10,.26][i]));
 if(bowMoving&&support)support.weight=bowTravel;
 const staffMount=[.054,kit.pack?.32:.126,.688];
 const staffMounted=useRig&&female&&kit.back==='spellstaff';
 const staffCue=o.equipmentTransfer?.spellstaff;
 const staffAge=staffCue?(combatTime-staffCue.at)/.255:-1;
 const staffMoving=useRig&&female&&!work&&!active&&!magicPose&&staffAge>=0&&staffAge<1&&
  (staffCue.drawing?kit.main==='spellstaff':staffMounted);
 const staffPath=staffMoving?(staffCue.drawing?staffAge:1-staffAge):0;
 const staffTravel=smooth((staffPath-.30)/.70),staffReach=smooth(staffPath/.30);
 const staffArc=Math.sin(staffTravel*Math.PI);
 const staffMountAxis=[-.61,0,.792];
 const staffPoseAxis=staffMountAxis.map((v,i)=>ratio(staffTravel,v,[-.81,-.16,.59][i]));
 if(staffMoving&&support)support.weight=staffTravel;
 const targets=useRig?[-1,1].map((a,i)=>{
  if(o.boatCarry)return [a*.29,0,1.02];
  if(o.boatRowUntil>combatTime)return [a*.30,.14*Math.sin(combatTime*15)-.16,.50];
  if(a>0&&staffMoving){
   const rest=[.212,-gait*.8,.52],carry=[.15*build,-.133,.607];
   const target=staffMount.map((v,k)=>staffPath<.30?ratio(staffReach,rest[k],v):ratio(staffTravel,v,carry[k]));
   target[0]+=.164*staffArc+(staffPath<.30?.08*Math.sin(staffReach*Math.PI):0);
   target[2]+=.105*staffArc;
   return target;
  }
  if(a<0&&bowMoving){
   const rest=[-.212,gait*.8,.52],carry=[-.032*build,-.248,.464];
   const target=bowMount.map((v,k)=>bowPath<.30?ratio(bowReach,rest[k],v):ratio(bowTravel,v,carry[k]));
   target[0]-=.145*bowArc+(bowPath<.30?.105*Math.sin(Math.PI*bowReach):0);
   target[2]+=.11*bowArc;
   return target;
  }
  if(transfers[i])return transfers[i].target;
  const resting=restingTwoHandGrip&&!rangedIdle&&!swordGuard?(crossbow?[.073,.093,.645]:weapon==='bow'?[.12,.19,.67]:[.15,.133,.607]):[aa,bb,hh];
  const point=workHands[i]??(a===activeSide&&(kit.main||kit.off||active||guard||magicPose)?resting:
   a<0&&shieldReady?shieldHand:
   a===-activeSide&&freeHand&&!(a<0?kit.off:kit.main)?freeHand:
   bowCarry?(female?[-activeSide*.095,.185,.60]:null):
   supporting?[-.15,bb+.11,hh-.055]:a<0&&kit.off?[-.24,guard?.23:.09,.45]:null);
  return point?[point[0]*build,-point[1],point[2]]:null;
 }):null;
 const gripCurl=kind=>kind==='book'?.40:kind==='woodShield'?.65:kind?1:0;
 const gripAxes=useRig&&(wristGrip||shieldReady||bowMoving||staffMoving||transfers.some(Boolean))?[-1,1].map((a,i)=>{
  if(a<0&&bowMoving)return bowPoseAxis;
  if(a>0&&staffMoving)return staffPoseAxis;
  if(transfers[i])return i?transferAxis(transfers[i].travel):[0,0,1];
  return a<0&&shieldReady?[0,0,1]:wristGrip&&(a===activeSide||support&&weapon!=='bow')?
  [headed[0]*sideX+headed[1]*sideY,-headed[0]*faceX-headed[1]*faceY,headed[2]]:
  a>0&&wristGripWeapons.has(kit.main)?[.15,-.76,.4]:null;
 }):null;
 // Rotate the shoulders ahead of contact and let them unwind during
 // recovery. The hands are solved afterwards in the same body space.
 const wind=chain?-.245*chain.blend*Math.sin(chain.phase):swing?activeSide*(.19*smooth(prepare)-.38*smooth(contact))*(1-smooth(settle)):
  -activeSide*(draw*.32+castDrive*.15);
 const breath=motionState&&!work&&!sitting&&!active&&!guard?
  .014*(1-effort)*Math.sin(motionState.time*2.45+(num%37)):0;
 const rig=useRig?addWayfarerCharacter(mesh,o,look,visual,{
  wind,breath,saddleTurn,rideCut,mounted,kick,
  yaw,height:h,scale,phase:rawPhase,stride:o.stride??0,travel:axes,footPlacement:o.footPlacement,seat:mounted?.36:sitting?sit:null,lean:lean*2.5,hands:targets,support,
  gripAxes,freePalm:freeHand&&!(activeSide>0?kit.off:kit.main)?freePalm:null,grips:staffMoving?[staffTravel,staffReach]:bowMoving?[ratio(bowReach,0,1),bowTravel*.48]:leftBow&&!work?[1,ratio(lowReady,1,.48)]:[staffFocus?supportWeight:gripCurl(kit.off??(support?weapon:null)),gripCurl(work?.tool??kit.main)],belt:!!(kit.beltLight||isPortableLightKind(kit.wornCargo?.hip?.item)),back:!!(kit.pack||kit.back||isPortableLightKind(kit.wornCargo?.back?.item))
 }):null;
 const chestLow=plate?'#707b88':look&&leather?'#754b36':look&&robe?'#574480':hue;
 const chestTop=plate?'#9ea9ad':look&&leather?'#89634b':look&&robe?'#7865a0':shade(hue,.14);
 if(morphology||wight){
  raider(mesh,p,morphology?.kind??'Wight',lean,face,hue,regalia,o.weapon==='wand'||o.weapon==='spellstaff');
 }else if(!rig){
  joint(0,lean*.42,.33,.12,.158*hips,.14,.217,.30,chestLow,7);
  joint(0,lean,.63,.14,.217,.084,.118,.10,chestTop,7);
  if(fit&&detail&&!plate)clothedChest(mesh,p,lean,fit,chestLow); // rigid armor keeps its own shape
  box(0,0,.404,.314*waist,.253,.045,'#544436');
  box(.004,.133,.403,.055,.030,.049,role?'#d5aa5c':'#8c835d');
 }

 const beltFrame=side=>{
  if(rig?.belt)return rig.belt(side);
  const z=.398,a=((morphology||wight)?.159:.157*waist)*side,b=morphology||wight?lean*Math.min(1,z*1.66):0;
  const contact=p(a,b,z),origin=p(0,b,z),upper=p(a,b,z+.10),ahead=p(a,b+.1,z);
  return {contact,out:contact.map((v,i)=>v-origin[i]),up:upper.map((v,i)=>v-contact[i]),forward:ahead.map((v,i)=>v-contact[i])};
 };
 const show=(kind,a,b,z,{hand,...opt}={})=>{
  if(!kind)return false;
  const out={origin:rig&&hand?rig.hand(hand):p(a,b,z),fit:rig&&hand?'hand':null,yaw,right:side,scale,detail,heated:!!hand&&(hand<0?kit.heatOff:kit.heatMain),oiled:!!hand&&(hand<0?kit.oilOff:kit.oilMain),heatClock:combatTime,...opt};
  // Flexed chain/linen implements extend to the same actual radial sweep tip
  // as the authority. Handle/head geometry stays unchanged; only links uncoil.
  if(active&&cue.ankleStab&&hand){out.axis=[0,0,1];out.right=[sideX,sideY,0];}
  if(active&&cue.propItem===kind&&combo&&clock>=cue.impact&&clock<=cue.contactEnd){
   const angle=meleeVisualHeading(o,cue,clock)+combo.phase;
   const dx=x+Math.cos(angle)*cue.propReach-out.origin[0],dy=y+Math.sin(angle)*cue.propReach-out.origin[1],length=Math.hypot(dx,dy);
   out.axis=[dx,dy,0];out.right=[-Math.sin(angle),Math.cos(angle),0];out.propReach=length/Math.max(.1,out.scale);
  }
  return addEquipmentModel(mesh,kind,out);
 };
 if(o.mudArmorUntil>combatTime){joint(0,lean*.78,.48,.154,.222,.164,.233,.245,'#7c633e',7);joint(0,lean*.86,.61,.162,.232,.12,.18,.075,'#9b8050',7);}
 if(o.ribbonUntil>combatTime)show('classBlackRibbon',-.18,.115,.63,{axis:[-.19*sideX,-.19*sideY,-1],scale:scale*.8});
 if(kit.pack&&rig?.back){
  const mount=rig.back;
  addEquipmentModel(mesh,kit.pack,{origin:mount.origin,yaw,axis:mount.axis,right:mount.right,scale:scale*.69,fit:'back'});
  for(const strap of mount.straps)for(let i=1;i<strap.length;i++)
   workBeam(mesh,strap[i-1],strap[i],.022*scale,.007*scale,'#513b30',sideX,sideY);
 }else if(kit.pack)show(kit.pack,0,-.223,.682,{scale:scale*.95});
 if(rig&&(bowMounted||bowMoving)){
  const mount=rig.bindPoint('chest',bowMount);
  const hand=bowMoving?rig.hand(-1):mount,attached=smooth(bowTravel/.22);
  const origin=mount.map((v,i)=>ratio(attached,v,hand[i]));
  const axis=bowMoving?rig.grip(-1).axis:[sideX*.55,sideY*.55,.835];
  const turn=Math.PI*(1-bowTravel);
  const right=[faceX*Math.cos(turn)-sideX*Math.sin(turn),faceY*Math.cos(turn)-sideY*Math.sin(turn),-.64*bowTravel];
  addEquipmentModel(mesh,'bow',{origin,yaw,axis,right,scale:scale*.86,fit:'hand',detail:true});
 }
 if(rig&&(staffMounted||staffMoving)){
  const mount=rig.bindPoint('chest',staffMount);
  const grip=staffMoving?rig.grip(1):null;
  const palm=staffMoving?rig.hand(1):mount,attached=smooth(staffTravel/.22);
  const origin=mount.map((v,i)=>ratio(attached,v,palm[i]));
  const axis=grip?.axis??[-sideX*.61,-sideY*.61,.792];
  const right=side.map((v,i)=>ratio(attached,v,grip?.right[i]??v));
  addEquipmentModel(mesh,'spellstaff',{origin,yaw,axis,right,scale,fit:'hand',detail:true});
 }
 if(kit.back&&!bowMounted&&!staffMounted){
  const behind=kit.pack?-.38:-.203,wide=['bow','crossbow','ballista'].includes(kit.back);
  const slope=rig&&wide?.67:.48;
  const options={axis:[sideX*slope,sideY*slope,.82],short:true,scale:scale*(wide?.90:.85)};
  if(rig?.back){
   const mount=rig.back;
   const axis=mount.axis.map((v,i)=>v*.82+mount.right[i]*slope);
   addEquipmentModel(mesh,kit.back,{...options,origin:mount.stow(kit.pack?.205:.033),axis,yaw,right:mount.right,detail:true});
  }
  else{
   show(kit.back,0,behind,.53,options);
   box(.137,behind+.024,.629,.055,.061,.038,'#7b533c',.17);
  }
 }
 if(rig){
  for(const [i,kind] of ['woodShield','sword'].entries()){
   const transfer=transfers[i];
   if(!transfer&&!(i?kit.hip===kind:carriedShield))continue;
   const a=i?1:-1,mount=rig.bindPoint(i?'pelvis':'chest',mounts[i]);
   const progress=transfer?.travel??0,attached=smooth(progress/.22);
   const grip=transfer?rig.grip(a):null;
   const palm=transfer?rig.hand(a):mount;
   const origin=mount.map((v,k)=>ratio(attached,v,palm[k]));
   const axis=i?(grip?.axis??[-faceX*.68,-faceY*.68,-.733]):[0,0,1];
   const twist=progress*Math.PI;
   const right=i?side.map((v,k)=>ratio(attached,v,grip?.right[k]??v)):
    [sideX*Math.cos(twist)+faceX*Math.sin(twist),sideY*Math.cos(twist)+faceY*Math.sin(twist),0];
   addEquipmentModel(mesh,kind,{origin,yaw,axis,right,scale:scale*(i?.86:.91),fit:'hand',detail:true});
  }
 }
 for(const [k,row] of Object.entries(kit.wornCargo??{})){
  if(rig&&k==='back'&&row.item==='woodShield')continue;
  if(isPortableLightKind(row.item)){
   if(k==='hip')drawBeltLight(mesh,row.item,beltFrame(-1),yaw,scale*.60,false,detail);
   else if(rig?.back){
    const m=rig.back;
    addEquipmentModel(mesh,row.item,{origin:m.stow(kit.pack?.205:.039),axis:m.axis,right:m.right,yaw,scale:scale*.68,lit:false,detail,fit:'back'});
   }else show(row.item,0,kit.pack?-.31:-.156,.65,{scale:scale*.68,lit:false});
   continue;
  }
  if(k==='back'&&row.item==='classTravelCloak'){for(let j=0;j<5;j++){const a=-.22+j*.088,b=a+.088;mesh.quad(p(a*.70,-.14,.72),p(b*.70,-.14,.72),p(b,-.18,.24),p(a,-.18,.24),j%2?'#526b75':'#607d85');mesh.quad(p(a,-.18,.24),p(b,-.18,.24),p(b*.70,-.14,.72),p(a*.70,-.14,.72),'#405761');}continue;}
  const back=k==='back',n=row.item==='wood'?Math.min(3,row.qty??1):1;
  for(let i=0;i<n;i++)show(row.item,(back?0:-.262)+(i-(n-1)/2)*.082,back?(kit.pack?-.39:-.267):-.041,back?.57:.43,
   {axis:[(back?.44:-.26)*sideX,(back?.44:-.26)*sideY,back?.85:-.90],short:!back,scale:scale*(back?.86:.69)});
 }
 if(kit.hip&&!(rig&&kit.hip==='sword'))show(kit.hip,-.235,-.030,.391,{
  axis:[-sideX*.23,-sideY*.23,-.89],short:true,scale:scale*.67
 });
 if(kit.body)show(kit.body,-.196,.001,.465,{scale:scale*.72});
 if(kit.beltLight)drawBeltLight(mesh,kit.beltLight,beltFrame(1),yaw,scale*.60,kit.lit,detail);
 for(let i=0;i<kit.holstered.length;i++){
  const k=kit.holstered[i];if(workUsesEquipment(work,k))continue;
  const pos=i===0&&!kit.hip&&!kit.body?-.234:.235+i*.043;
  show(k,pos,-.070-i*.019,.385,{axis:[faceX*.42,faceY*.42,-1],short:true,scale:scale*.53});
 }
 const carriedIce=o.carryIce?.hand??o.iceCarryPose;
 if(carriedIce){
  const side=carriedIce==='off'?-.32:.32,u=.24;
  addCarvedIceModel(mesh,sx(side,u),sy(side,u),h+.4*scale,.247*scale,.156*scale,yaw+.18);
 }
 if(!rig&&plate){
  const breast=lean*.67;
  for(let row=0;row<3;row++){
   const high=.455+row*.052,span=.136+row*.023,depth=.123+breast+row*.006;
   box(0,depth,high,span*2,.032,.040,row%2?'#9aa7ae':'#7b8d98');
   for(const sign of [-1,1])box(sign*span*.70,depth+.024,high+.012,.023,.014,.019,'#c5b18b');
  }
 }else if(!rig&&leather){
  for(const a of [-1,1])box(a*.111,.132+lean*.55,.445,.063,.024,.16,a<0?'#70523d':'#866144',a*.12);
  box(0,.149+lean*.60,.529,.097,.021,.063,'#b08453');
 }else if(!rig&&robe){
  if(look)joint(0,0,.13,.154,.157*hips,.125,.137*waist,.285,'#574480',8);
  for(const a of [-1,1])box(a*.052,.136+lean*.68,.46,.022,.019,.171,'#c5a565');
  jewel(mesh,sx(0,.154+lean*.72),sy(0,.154+lean*.72),h+scale*.566,.041,.030,.06,'#81c6c3',5,yaw);
 }
 const armored=plate||monster&&watch;
 if(smallKin){
  for(const [i,a] of [-1,1].entries()){
   const isMain=a===activeSide;
   const armed=weapon||kit.off||swing;
   const hand=workHands[i]??(isMain&&armed?[aa,bb,hh]:
    a<0&&kit.off?shieldHand:!isMain&&freeHand?freeHand:[a*.263,-a*gait*.8,.36]);
   const standing=p(...hand),shoulder=p(a*.214,.006,.606);
   const phase=(i*split+.48+.025*rush)%1;
   const ground=goblinFoot(i+2,a*.235,.315+.045*rush,phase,.177+.087*rush,(.088+.085*rush)*force);
   const contact=standing.map((v,j)=>ratio(hunch,v,ground[j]));
   const pole=[-faceX*.67+a*sideX*.58,-faceY*.67+a*sideY*.58,-.42+.5*hunch];
   goblinHands[i]=kinLimb(mesh,shoulder,contact,.303*scale,.275*scale,pole,.139*scale,face,.067*scale,hue,true);
  }
 }else if(!rig)for(const a of (brace?[1,-1]:[-1,1])){
  const elbow=.226*a,relay=a*.022,travel=-a*gait;
  const trail=effort*a*Math.sin(kinCycle-.49)*(.021+.019*sprint);
  const sleeve=armored?'#7b8a96':look&&leather?'#704b38':look&&robe?'#655187':shade(hue,a<0?-.05:.07);
  if(morphology||wight){
   const hand=work?workHands[a<0?0:1]:a===activeSide&&(weapon||swing)?[aa,bb,hh]:a===-activeSide&&shieldReady?shieldHand:
    a===-activeSide&&freeHand?freeHand:[elbow+relay+trail*.32,travel*(.8+.42*sprint)+.123*sprint+trail,.38+sprint*(.129+.52*travel)+.36*trail+.12*travel];
   let grip=null;
   if(brace){
    // Project the shared grip into both shoulder reach spheres before
    // either arm solves IK, so the second wrist cannot float off the shaft.
    const gap=(weapon==='sword'?.094:.166)*scale*righthandScale/(Math.hypot(...headed)||1);
    const delta=headed.map(v=>v*gap);
    if(a<0)grip=kinHands[1].map((v,i)=>v+delta[i]);
    else{
     grip=p(...hand);
     const limit=1.985*Math.hypot(...p(0,0,.62).map((v,i)=>v-p(0,0,.42)[i]));
     const L=p(-.194,0,.62).map((v,i)=>v-delta[i]),R=p(.194,0,.62);
     for(let pass=0;pass<5;pass++)for(const center of [L,R]){
      const diff=grip.map((v,i)=>v-center[i]),len=Math.hypot(...diff);
      if(len>limit)grip=diff.map((v,i)=>center[i]+v*limit/len);
     }
    }
   }
   kinHands[a<0?0:1]=raiderArm(mesh,p,a,hand,face,hue,grip);
  }else if(work){
   const hand=workHands[a<0?0:1];
   const shoulder=p(elbow,.015+lean*.70,.603);
   const hinge=reach(ratio(.55,elbow,hand[0])+a*.039,ratio(.50,lean*.7,hand[1])+.02,ratio(.48,.54-bodyDrop(.54),hand[2])-.055);
   const end=reach(...hand);
   workBeam(mesh,shoulder,hinge,.116,.109*scale,sleeve,sideX,sideY);
   workBeam(mesh,hinge,end,.083,.074*scale,sleeve,sideX,sideY);
   jewel(mesh,end[0],end[1],end[2]-.039*scale,.045,.045,.078*scale,face,5,yaw);
  }else if(!supporting||a===activeSide||magicPose||bowCarry){
  joint(elbow,travel*.32,.46,.062,.067,.071,.082,.213,sleeve,5);
  if((a===activeSide&&(guard||active||rangedIdle||magicPose||swordGuard))||
     (a===-activeSide&&(freeHand||shieldReady))){
   const [handSide,handReach,handHeight]=a===activeSide?[aa,bb,hh]:shieldReady?shieldHand:freeHand;
   const a0=p(elbow,.02,.52),a1=p(handSide,handReach,handHeight);
   const corners=(v,side,up)=>[v[0]+sideX*side,v[1]+sideY*side,v[2]+up];
   mesh.quad(corners(a0,-.046,0),corners(a1,-.041,0),corners(a1,.041,0),corners(a0,.046,0),shade(hue,.12));
   mesh.quad(corners(a0,-.046,.035),corners(a0,-.046,-.035),corners(a1,-.041,-.03),corners(a1,-.041,.03),hue);
   joint(handSide,handReach,handHeight-.035,.055,.053,.054,.05,.075,face,5);
  }else joint(elbow+relay,travel*.80,.393,.046,.047,.046,.047,.093,face,5);
  }
  if(armored)jewel(mesh,sx(elbow,.011),sy(elbow,.011),h+scale*(.594-bodyDrop(.594)),.085,.091*build,scale*.123,'#a7b1b8',5,yaw);
  else if(look&&leather)box(elbow,.008,.469,.127,.132,.081,'#614737',a*.11);
 }
 if(rig){
  // The body, eyes, hair and garments are already skinned together.
 }else if(look){
  const [jaw,brow,length,cheek]=humanHeadShape(look),width=visual.face/(o.child?visual.shoulder:build);
  const rise=(length-1)*.10,cap=length*.20+.80;
  if(detail){
   joint(0,lean,.688,.060,.057*width,.066,.067*width,.088,shade(face,-.06),6);
   joint(0,.023+lean,.751,.079,.072*jaw*width,.098,.105*brow*width,.116*cheek,face,8);
   joint(0,.015+lean,.751+.116*cheek,.098,.105*brow*width,.097,.101*brow*width,.052+rise,face,8);
   joint(0,.015+lean,.803+.116*cheek+rise,.097,.101*brow*width,.065,.071*width,.044,face,8);
   box(0,.115+lean,.797+rise,.035*width,.035,.042,shade(face,.04));
   box(0,.114+lean,.788+rise,.055*width,.011,.009,shade(face,-.34));
   for(const a of [-1,1]){
    box(a*.043*width,.115+lean,.841+rise,.024*width,.023,.016,visual.eyes??'#352a29');
    joint(a*.094*brow*width,.007+lean,.813,.029,.018*width,.021,.014*width,.042,shade(face,-.08),5);
   }
  }else{
   joint(0,lean,.688,.057,.057*width,.066,.067*width,.088,shade(face,-.06),5);
   joint(0,.019+lean,.751,.079,.072*jaw*width,.098,.105*brow*width,.116*cheek,face,5);
   joint(0,.015+lean,.751+.116*cheek,.098,.105*brow*width,.065,.071*width,.096+rise,face,5);
  }
  if(adult&&visual.presentation==='male')humanBeard(joint,box,look.beard,hairColor,lean,width,rise,detail);
  if(plate){
   joint(0,lean,.869+rise,.121,.120*brow*width,.118,.122*brow*width,.063,'#83949f',8);
   joint(0,lean,.932+rise,.118,.122*brow*width,.081,.084*width,.062,'#a3afb5',8);
   box(0,.126+lean,.829+rise,.166*brow*width,.038,.036,'#526674');
   box(0,.141+lean,.859+rise,.181*brow*width,.023,.020,'#b8c1c2');
  }else{
   humanHair(joint,box,look.hair,hairColor,lean,width*brow,cap,rise,detail);
   if(robe){
    for(const a of [-1,1])box(a*.113*width,-.013+lean,.812+rise,.051*width,.152,.137,'#655386',a*.15);
    joint(0,-.057+lean,.892+rise,.120,.119*brow*width,.066,.075*width,.106,'#78639c',8);
    box(0,-.072+lean,.799+rise,.170*width,.058,.130,'#5e4b83');
   }
  }
  if(plate&&o.factionColor)box(0,.156+lean*.85,.511,.104,.025,.153,o.factionColor);
 }else if(!morphology&&!wight){
 joint(0,lean,.688,.060,.058,.066,.069,.085,shade(face,-.06),6);
 joint(0,.017+lean,.752,.091,.092,.103,.105,.153,face,8);
 joint(0,.014+lean,.905,.103,.105,.065,.072,.056,face,8);
 if(armored&&!monster){
  joint(0,0+lean,.874,.110,.115,.111,.117,.061,'#83949f',8);
  joint(0,0+lean,.935,.111,.117,.081,.084,.065,'#9caab1',8);
  box(0,.118+lean,.829,.145,.036,.041,'#526674');
  if(o.factionColor)box(0,.156+lean*.85,.511,.104,.025,.153,o.factionColor);
 }else if(o.weapon==='wand'||o.weapon==='spellstaff'||wight){
  joint(0,0+lean,.885,.135,.152,.089,.105,.071,shade(hue,-.16),8);
  joint(0,0+lean,.956,.089,.105,.038,.043,.044,wight?'#797c9b':shade(hue,.08),8);
 }else{
  joint(0,0+lean,.910,.106,.105,.078,.083,.090,monster?shade(face,-.23):hairColor,8);
  box(0,-.066+lean,.842,.165,.072,.103,monster?shade(face,-.21):hairColor);
  if(!monster&&num%4===1)box(.061,-.083+lean,.755,.074,.13,.11,hairColor,-.14);
  if(!monster&&num%5===0)joint(0,.075+lean,.757,.031,.060,.04,.068,.061,shade(hairColor,.08),6);
 }
 for(const a of [-1,1])box(a*.043,.113+lean,.842,.024,.023,.019,monster?(wight?'#e5b2ec':'#e8c66c'):'#423431');
 if(goblin||ogre){
  for(const a of [-1,1])mesh.tri(p(a*.089,.01+lean,.872),p(a*.149,.005+lean,.912),p(a*.088,.058+lean,.798),face);
  if(ogre)for(const a of [-1,1])joint(a*.063,.115+lean,.777,.014,.013,.008,.008,.068,'#e6d6a8',5);
 }
 }
 if(o.subclassMudSealUntil>combatTime)box(0,.144+lean,.775,.105,.055,.062,'#725335');
 addChieftainRegalia(mesh,regalia,{p,box,joint,lean,step:gait,look:o});
 if((role||o.party)&&!regalia&&!rig){
  const cape=o.factionColor??(role===2?'#a94139':role?'#377e75':'#6e8277');
  mesh.quad(p(-.14,-.112,.665),p(.14,-.112,.665),p(.175,-.171,.31),p(-.175,-.171,.31),cape);
  mesh.quad(p(-.175,-.171,.31),p(.175,-.171,.31),p(.14,-.112,.665),p(-.14,-.112,.665),shade(cape,-.07));
 }else if(!monster&&!watch&&!rig){
  const apron=linen[(num>>>9)%linen.length];
  box(0,.112,.365,.218,.035,.165,apron);
  if(num%3!==0)box(-.162,.056,.36,.068,.094,.119,'#765441');
 }
 const off=workHands[0]??[-.272,guard?.21:monster?gait*.8:-gait,.45];
 if(brace&&kit.off==='woodShield'){
  show('woodShield',0,kit.pack?-.39:-.204,.512,{axis:[0,0,1],right:side,scale:scale*.89});
 }else if(kit.off==='woodShield'&&!transfers[0]){
  const mount=shieldReady?shieldHand:[off[0],off[1]+.075,off[2]];
  if(smallKin){
   const putAway=minmax(hunch*1.75,0,1),back=p(-.112,-.153,.531);
   const origin=goblinHands[0].map((v,i)=>ratio(putAway,v,back[i]));
   const turn=putAway*Math.PI;
   const right=[-sideX*Math.cos(turn)+faceX*Math.sin(turn),-sideY*Math.cos(turn)+faceY*Math.sin(turn),0];
   show(kit.off,...mount,{origin,right,scale:scale*ratio(putAway,.91,.78),fit:'hand'});
  }else show(kit.off,...mount,{hand:-1,right:[-sideX,-sideY,0],scale:scale*.91});
 }else if(kit.off&&kit.off!=='woodShield'&&(activeSide===1||work)){
  show(kit.off,...off,{hand:-1,axis:[faceX*.18,faceY*.18,1],lit:kit.lit,opened:['parchmentRoll','spellScroll'].includes(kit.off)&&magicPose,scale:scale*.93});
 }
 if(work){
  // The pose's working tool replaces the idle tool, not the other hand's
  // torch, and not equipment fastened to the back or belt.
  if(kit.main&&!workUsesEquipment(work,kit.main)){
   if(o.role>=2&&workHands[1])show(kit.main,...workHands[1],{hand:1,axis:[faceX*.18,faceY*.18,1],lit:kit.lit,scale:scale*.88});
   else if(!work.tool&&!work.bundle&&o.packPose?.hand&&workHands[1])show(kit.main,...workHands[1],{scale:scale*.88});
   else{
    const large=['quarterstaff','spellstaff','bow','crossbow','pick','shovel','shepherdCrook'].includes(kit.main);
    show(kit.main,large?.23:.262,large?kit.pack?-.405:-.231:-.084,.421,
     {axis:[sideX*.32,sideY*.32,large?.88:-.90],short:true,scale:scale*(large?.73:.61)});
   }
  }
  const b=work.bundle,f=work.blend,bundle=b&&[b[0]*f,b[1]*f,ratio(f,.425,b[2])];
  const hand=rig?rig.hand(1):goblinHands[1]??kinHands[1],base=workHands[1]?reach(...workHands[1]):null;
  const at=hand&&base&&work.tool?(a,b,z)=>reach(a,b,z).map((v,i)=>v+hand[i]-base[i]):reach;
  addActorWorkGear(mesh,{...work,hands:workHands,bundle},at,scale,yaw);return;
 }
 if(!weapon)return;
 const held=wristGrip&&rig?{...rig.grip(activeSide),...(weapon==='bow'?{right}:null)}:
  {axis:headed,right,...(kinHands[activeSide<0?0:1]?{origin:kinHands[activeSide<0?0:1],fit:'hand'}:{})};
 const liveString=drawingBow&&!!rig;
 const bowScale=scale*righthandScale;
 if(smallKin){
  const hand=goblinHands[activeSide<0?0:1];
  // Strap the implement across the upper back, above the arm sweep.
  const carry=p(.025,-.171,.544),putAway=minmax(hunch*1.75,0,1);
  carry[2]+=.124*hunch*scale;
  const origin=hand.map((v,i)=>ratio(putAway,v,carry[i]));
  const across=[sideX*.94+faceX*.28,sideY*.94+faceY*.28,.20];
  const axis=headed.map((v,i)=>ratio(putAway,v,across[i]));
  const strap=right.map((v,i)=>ratio(putAway,v,[faceX,faceY,0][i]));
  show(weapon,aa,bb,hh,{...held,origin,axis,right:strap,fit:'hand',scale:bowScale*ratio(putAway,.80,.67)});
 }else if(!(weapon==='sword'&&transfers[1])&&!(weapon==='bow'&&bowMoving)&&!(weapon==='spellstaff'&&staffMoving))
  show(weapon,aa,bb,hh,{hand:activeSide,...held,scale:bowScale,opened:['book','parchmentRoll','spellScroll'].includes(weapon)&&magicPose,dynamicString:liveString});
 if(liveString){
  const origin=rig.hand(activeSide),{vector}=equipmentAxes(yaw,held.axis,held.right);
  const at=local=>vector(local,bowScale).map((v,i)=>v+origin[i]);
  // Centers of the Fiber end rings on the fitted longbow mesh.
  const lower=at([-.1586,0,-.462]),upper=at([-.1525,0,.4697]);
  const fingers=rig.pinch(-activeSide);
  const tension=smooth(charge/.24)*(1-smooth(afterShot/.027));
  const nock=lower.map((v,i)=>ratio(tension,(v+upper[i])*.5,fingers[i]));
  workBeam(mesh,lower,nock,.0055*scale,.0055*scale,'#e6dcc0',sideX,sideY);
  workBeam(mesh,nock,upper,.0055*scale,.0055*scale,'#e6dcc0',sideX,sideY);
  if(charge>.23){
   const rest=at([.022,0,.062]),released=clock>=cue.impact;
   const tail=released?fingers:nock;
   const aim=equipUnit(rest.map((v,i)=>v-tail[i]),[faceX,faceY,0]);
   const length=.46*scale,tip=tail.map((v,i)=>v+aim[i]*length);
   if(!released){
    const flat=Math.hypot(aim[0],aim[1]);
    addFlyingArrow(mesh,{x:tip[0],y:tip[1],vx:aim[0],vy:aim[1],arrowSlope:aim[2]/Math.max(.001,flat),modelLength:length},tip[2]);
   }else if(afterShot<.13)o.arrowReleaseVisual?.({tip,aim,length});
  }
 }
 if(activeSide<0&&kit.main&&!leftBow){
  const secondary=gripAxes?.[1]&&rig?rig.grip(1):{axis:[faceX*.15,faceY*.15,1]};
  show(kit.main,.271,.05,.450,{hand:1,...secondary,scale:.83*scale});
 }
 if(supporting&&!rig&&!smallKin&&!magicPose&&supportWeight>0){
  const start=p(-.22,.025,.59),jointAt=p(-.15,bb+.10,hh-.09);
  const dist=tip||bowDraw?.17:.10,hand=p(aa-headed[0]*sideX*dist-headed[1]*sideY*dist,bb+dist*.63,hh+(bowDraw?.045:-.09));
  workBeam(mesh,start,jointAt,.106,.098*scale,hue,sideX,sideY);
  workBeam(mesh,jointAt,hand,.084,.074*scale,hue,sideX,sideY);
  jewel(mesh,hand[0],hand[1],hand[2]-.036*scale,.045,.046,.071*scale,face,5,yaw);
 }

}

// Equipment shapes are built once and shared by the 3D world, Classic sprites,
// first-person hands and inventory displays. Canonical coordinates are relative
// to the grip of implements, not their geometric center.
const equipmentAliases=Object.freeze({furn_handTorch:'handTorch',furn_lantern:'lantern',furn_bucket:'bucket',furn_sack:'sack'});
const equipmentKinds=new Set([...Object.keys(CLASS_PROPS),'shepherdCrook','quarterstaff','spellstaff','greatclub','wand','sword','axe','hatchet','pick','shovel','hammer','sickle','knife','gauntlet','bow','crossbow','ballista','book','armor','leathers','robes','woodShield','sack','bag','backpack','handTorch','lantern','bucket','dirtBucket','wood','spellDeck','parchmentRoll','spellScroll','blankSpellCard','spellCard']);
const earthVisualKinds=new Set(['pick','shovel','bucket','dirtBucket','hatchet']);
const trimWood='#c9a176',oak='#855937',deepWood='#563821',steel='#aebec1',brightSteel='#d9e3dd',wornBrass='#b98c55';
const gearMeshCache=new Map();
function sculptEquipment(mesh,kind,short,lit,detail,opened){
 const box=(x,y,z,w,d,h,color,yaw=0)=>mesh.box(x,y,z,w,d,h,color,yaw);
 const cylinder=(z,r,R,h,color,n=6)=>
  prism(mesh,0,0,z,r,r,R,R,h,color,n,0,color);
 const horiz=(a,b,rise,depth,color,thick=.035)=>{
  const [u,v]=a,[x,z]=b,dx=x-u,dz=z-v,l=Math.hypot(dx,dz)||1;
  const nx=dz*rise/l,nz=-dx*rise/l;
  const A=[u-nx,depth-thick,v-nz],B=[x-nx,depth-thick,z-nz],C=[x+nx,depth-thick,z+nz],D=[u+nx,depth-thick,v+nz];
  const E=[A[0],depth+thick,A[2]],F=[B[0],depth+thick,B[2]],G=[C[0],depth+thick,C[2]],H=[D[0],depth+thick,D[2]];
  mesh.quad(A,B,C,D,color);mesh.quad(H,G,F,E,shade(color,.06));
  mesh.quad(A,E,F,B,shade(color,-.18));mesh.quad(D,C,G,H,shade(color,-.12));
 };
 const flat=(outline,depth,width,color)=>{
  const center=outline.reduce((p,[x,z])=>[p[0]+x/outline.length,p[1]+z/outline.length],[0,0]);
  const f=[center[0],depth+width,center[1]],back=[center[0],depth-width,center[1]];
  for(let i=0;i<outline.length;i++){
   const [x,z]=outline[i],[xx,zz]=outline[(i+1)%outline.length];
   const p=[x,depth-width,z],q=[xx,depth-width,zz],P=[x,depth+width,z],Q=[xx,depth+width,zz];
   mesh.tri(f,P,Q,i%4===0?shade(color,.09):color);
   mesh.tri(back,q,p,shade(color,-.14));mesh.quad(p,q,Q,P,shade(color,-.20));
  }
 };
 const leather='#694a36',sienna='#9a6c45';
 if(kind==='wood'){
  const length=short?.45:.65;
  cylinder(-length/2,.053,.065,length,'#865936',detail?8:5);
  cylinder(length/2-.007,.046,.046,.009,'#c7965a',detail?8:5);
  cylinder(-length/2-.003,.047,.047,.009,'#bd8951',detail?8:5);
 }else if(kind==='shepherdCrook'){
  cylinder(-.49,.018,.017,.99,oak,detail?6:4);
  cylinder(-.102,.026,.026,.224,deepWood,6);
  const hook=[[0,.492],[.012,.552],[.052,.597],[.112,.605],[.161,.578],[.184,.523],[.176,.469]];
  for(let i=0;i<hook.length-1;i++)horiz(hook[i],hook[i+1],.019,0,i<3?oak:trimWood,.017);
 }else if(['quarterstaff','spellstaff','greatclub','wand'].includes(kind)){
  const wand=kind==='wand',club=kind==='greatclub',magic=wand||kind==='spellstaff';
  const low=wand?-.069:club?-.225:-.47,reach=wand?.333:club?.43:kind==='spellstaff'?.56:.64;
  cylinder(low,club?.025:.020,club?.05:wand?.011:.019,reach-low,kind==='quarterstaff'?trimWood:oak,detail?6:4);
  cylinder(-.076,club?.035:.027,club?.035:.027,.15,deepWood,4);
  if(detail){
   cylinder(-.078,.030,.030,.020,wornBrass,4);
   cylinder(.066,.029,.029,.020,wornBrass,4);
  }
  if(magic){
   const base=reach-.01;
   cylinder(base-.065,.030,.044,.078,'#77736b',4);
   jewel(mesh,0,0,base,.050,.047,wand?.101:.147,'#87dbb0',5,0,.45);
   if(detail&&kind==='spellstaff'){
    box(-.034,.016,base+.016,.028,.034,.077,'#677e69',-.22);
    box(.036,.019,base+.018,.027,.032,.061,'#a5d6ae',.22);
   }
  }else if(club)prism(mesh,0,0,.20,.055,.044,.102,.088,.28,'#825a39',6,0,'#ba8857');
  return;
 }
 if(kind==='sword'){
  cylinder(-.145,.031,.031,.045,wornBrass,5);
  box(0,0,-.11,.047,.039,.14,deepWood);
  box(0,0,.025,.224,.061,.046,wornBrass,0);
  if(short){
   flat([[-.046,.055],[.052,.055],[.044,.51],[0,.63],[-.04,.52]],0,.036,'#563632');
   box(0,0,.082,.098,.075,.026,wornBrass);
   if(detail)box(0,0,.50,.083,.064,.026,wornBrass);
  }else{
   flat([[-.047,.066],[.047,.066],[.037,.56],[0,.655],[-.037,.56]],0,.017,steel);
   if(detail)flat([[-.014,.088],[.014,.088],[0,.623]],.022,.003,brightSteel);
  }
  return;
 }
 if(['axe','hatchet','pick','shovel','hammer','sickle','knife'].includes(kind)){
  const spans={axe:[-.28,.43],hatchet:[-.15,.30],pick:[-.235,.44],shovel:[-.28,.46],hammer:[-.12,.27],sickle:[-.117,.22],knife:[-.09,.09]};
  const [low,z]=spans[kind];
  cylinder(low,.021,.023,z-low+.035,trimWood,detail?5:4);
  if(kind==='axe'||kind==='hatchet'){
   flat([[-.063,z-.04],[.045,z-.036],[.141,z-.10],[.163,z-.055],[.157,z+.061],[.093,z+.101],[.033,z+.052],[-.060,z+.043]],0,.025,steel);
   if(detail)flat([[.121,z-.078],[.163,z-.055],[.157,z+.061],[.093,z+.101],[.132,z+.031]],.027,.004,brightSteel);
   box(-.041,0,z-.029,.074,.070,.075,'#747d78');
  }else if(kind==='pick'){
   flat([[-.213,z-.063],[-.171,z+.020],[-.105,z+.05],[.041,z+.055],[.136,z+.029],[.231,z-.051],[.138,z-.019],[.064,z-.014],[-.083,z-.012]],0,.021,steel);
   box(0,0,z-.073,.078,.075,.073,'#6f7771');
  }else if(kind==='shovel'){
   flat([[-.031,z-.05],[.032,z-.05],[.098,z+.029],[.093,z+.118],[.054,z+.181],[0,z+.210],[-.067,z+.169],[-.099,z+.103],[-.098,z+.028]],0,.024,steel);
   if(detail){
    flat([[0,z-.044],[.020,z+.12],[0,z+.179],[-.012,z+.122]],.026,.006,brightSteel);
    box(0,0,low-.025,.090,.051,.034,deepWood);
   }
  }else if(kind==='hammer'){
   box(0,0,z-.046,.197,.092,.091,'#788b8d');box(0,0,z+.037,.184,.086,.017,brightSteel);
  }else if(kind==='knife'){
   flat([[-.026,z-.07],[.037,z-.07],[.025,z+.12],[-.011,z+.20],[-.029,z+.10]],0,.014,steel);
  }else{
   flat([[-.024,z-.018],[.119,z+.055],[.150,z+.103],[.114,z+.179],[.051,z+.193],[.091,z+.143],[.071,z+.092],[-.026,z+.026]],0,.017,steel);
  }
  return;
 }
 // Lightweight spell media geometry, centered on the existing hand grip.
 if(kind==='spellDeck'||kind==='blankSpellCard'||kind==='spellCard'){
  const deck=kind==='spellDeck',thickness=deck?.042:.004;
  box(0,0,-.061,.103,thickness,.148,'#e3d1a1');
  if(deck){
   box(0,0,-.064,.109,.007,.154,'#684a43');
   for(let i=1;i<5;i++)box(0,-thickness/2+.006*i,-.058,.104,.0015,.144,'#8a6d4e');
  }
  box(0,thickness/2+.002,-.056,.084,.002,.132,'#c9b781');
  if(kind!=='blankSpellCard'){
   box(0,thickness/2+.005,.007,.052,.002,.006,'#765144');
   box(0,thickness/2+.005,.040,.031,.002,.009,'#513f60');
   box(0,thickness/2+.005,.068,.038,.002,.005,'#765144');
  }
  return;
 }
 if(kind==='spellScroll'||kind==='parchmentRoll'){
  const scroll=kind==='spellScroll',width=scroll?.173:.228;
  if(opened){
   box(0,0,-.095,width,.005,.26,'#dfcda0');
   for(const d of [-1,1])box(d*width*.49,.004,-.095,.017,.008,.26,'#a7895e');
   for(let i=0;i<6;i++)box(0,.004,-.064+i*.033,width*(i%2?.64:.78),.002,.004,'#715140');
  }else{
   cylinder(-.083,.035,.035,.19,'#dfcda0',detail?8:5);
   cylinder(-.087,.038,.038,.008,'#ac9063',6);
   cylinder(.104,.038,.038,.008,'#ac9063',6);
   cylinder(.005,.037,.037,.015,scroll?'#8c302f':'#6b5138',6);
  }
  return;
 }
 if(kind==='book'){
  if(opened){
   const pages=(dir,c,binding)=>{
    const X=dir*.148,H=.10;
    mesh.quad([0,0,-.11],[X,0,-.10],[X,0,.10],[0,0,.11],binding);
    mesh.quad([0,.026,-.095],[X*.93,.052,-.084],[X*.93,.052,.085],[0,.026,.095],c);
    if(detail)for(const z of [-.050,-.015,.024,.055]){
     mesh.quad([dir*.025,.031,z],[X*.72,.050,z],[X*.72,.050,z+.005],[dir*.025,.031,z+.005],'#806959');
    }
   };
   pages(-1,'#dcc9a0','#4f354d');pages(1,'#ead9b3','#633956');
   box(0,0,-.107,.030,.049,.221,'#704663');
  }else{
   box(0,0,-.103,.228,.102,.22,'#663d63');
   box(.014,.004,-.091,.204,.110,.195,'#e4d1a4');
   box(0,.060,-.103,.231,.019,.217,'#895080');
   box(0,-.067,-.103,.231,.019,.217,'#552c51');
   box(-.105,0,-.103,.043,.142,.222,'#624044');
   jewel(mesh,.020,.076,-.003,.043,.014,.050,'#baa86f',4);
   if(detail)for(const x of [-.088,.087])for(const z of [-.073,.083])box(x,.076,z,.025,.015,.023,'#c6a871');
  }
  return;
 }
 if(kind==='bow'){
  const limbs=[[-.018,-.444],[.043,-.366],[.125,-.23],[.142,0],[.125,.23],[.043,.366],[-.018,.444]];
  for(let i=1;i<limbs.length;i++)horiz(limbs[i-1],limbs[i],i===3||i===4?.020:.015,0,trimWood,.017);
  horiz(limbs[0],limbs.at(-1),.004,0,'#e6dcc0',.005);
  box(.142,0,-.085,.055,.059,.17,deepWood);
  return;
 }
 if(kind==='crossbow'||kind==='ballista'){
  const m=kind==='ballista'?1.30:1;
  box(0,0,-.20,.068*m,.098*m,.60*m,oak);
  box(0,0,-.197,.108*m,.122*m,.147*m,deepWood);
  for(const d of [-1,1]){
   horiz([0,.19*m],[d*.226*m,.225*m],.037,0,trimWood,.036);
   horiz([d*.226*m,.225*m],[d*.295*m,.148*m],.023,0,oak,.029);
   horiz([d*.295*m,.148*m],[0,.067*m],.006,.037,'#e5d4ad',.005);
  }
  box(0,.055,.022,.056*m,.027,.25*m,steel);
  return;
 }
 if(kind==='gauntlet'){
  box(0,0,-.064,.106,.097,.124,leather);
  box(0,0,-.015,.117,.109,.076,steel);
  for(const x of [-.039,-.011,.017,.043])box(x,.052,.030,.023,.035,.051,brightSteel);
  return;
 }
 if(kind==='woodShield'){
  const out=Array.from({length:detail?10:6},(_,i)=>{
   const a=i*tau/(detail?10:6);return[Math.cos(a)*.193,Math.sin(a)*.219];
  });
  flat(out,0,.026,'#7e5638');
  flat(out.map(([x,z])=>[x*.84,z*.84]),.033,.006,'#a9794a');
  if(detail)for(const x of [-.073,.073])box(x,.039,-.139,.013,.009,.275,'#835435');
  // Riveted face boss.
  const ring=out.map(([x,z])=>[x*.29,.041,z*.27]);
  for(let i=0;i<ring.length;i++)mesh.tri([0,.093,0],ring[i],ring[(i+1)%ring.length],i%2?brightSteel:'#879599');
  return;
 }
 if(kind==='handTorch'||kind==='lantern'){
  if(kind==='handTorch'){
   torchHardware(box,0,0,-.175,.154,.154,.48,lit);
   if(lit){
    jewel(mesh,0,0,.293,.054,.049,.112,'#e58d47',5,0,.26);
    jewel(mesh,.010,.002,.318,.031,.032,.085,'#ffe6a2',4,0,.28);
   }
  }else lanternHardware(box,0,0,-.285,.164,.17,.236,lit);
  if(kind==='lantern')horiz([-.055,-.039],[.055,-.039],.013,0,'#756146',.016);
  return;
 }
 if(kind==='bucket'||kind==='dirtBucket'){
  prism(mesh,0,0,-.278,.108,.10,.131,.124,.198,'#936747',detail?8:6,0,kind==='bucket'?'#68aeb7':'#8a6143');
  cylinder(-.245,.114,.116,.027,'#5e665f',detail?8:6);
  cylinder(-.127,.129,.130,.024,'#697069',detail?8:6);
  for(const sign of [-1,1]){
   box(.113*sign,0,-.110,.018,.026,.111,'#726a57');
   horiz([.113*sign,.001],[0,.028],.012,0,'#787a6b',.010);
  }
  return;
 }
 if(['sack','bag','backpack'].includes(kind)){
  if(kind==='sack'){
   prism(mesh,0,0,-.258,.104,.09,.092,.069,.208,'#bf9f70',detail?8:6,0,'#d4bb93',.011,0);
   cylinder(-.061,.041,.046,.035,'#7e5738',5);
   cylinder(-.032,.052,.029,.027,'#ceaa76',5);
  }else{
   const u=kind==='backpack'?1.36:1;
   prism(mesh,0,0,-.235*u,.102*u,.064*u,.123*u,.076*u,.23*u,leather,6,0,'#a07451');
   box(0,.038*u,-.068*u,.221*u,.107*u,.078*u,sienna);
   box(0,.084*u,-.164*u,.100*u,.035*u,.108*u,'#a2744e');
   for(const d of [-1,1]){
    box(d*.057*u,.104*u,-.185*u,.023*u,.017*u,.167*u,'#584031');
    if(detail)box(d*.057*u,.115*u,-.104*u,.030*u,.011*u,.032*u,'#b89667');
   }
   if(kind==='backpack'&&detail){
    box(0,-.025*u,.001*u,.254*u,.084*u,.077*u,'#8c8471');
    for(const d of [-1,1])box(d*.075*u,-.025*u,-.009*u,.035*u,.107*u,.099*u,'#535447');
   }
  }
  return;
 }
 // Inventory views use the same colour and shape language as the installed
 // armor rig rather than putting a helmet sprite in place of the whole piece.
 if(kind==='armor'||kind==='leathers'||kind==='robes'){
  const mail=kind==='armor',robe=kind==='robes',ink=mail?'#7b8d98':robe?'#655187':'#886044',edge=mail?'#a7b1b8':robe?'#b4946c':'#bf8e5c';
  prism(mesh,0,0,-.262,.114,.179,.125,.217,.358,ink,detail?8:6,0,edge);
  for(const d of [-1,1]){
   const x=.183*d;
   box(x,0,.048,.17,.228,.081,edge,d*.24);
   if(robe)box(d*.067,.107,-.164,.029,.026,.248,edge);
  }
  if(robe)prism(mesh,0,0,-.54,.19,.256,.131,.179,.308,'#514477',6,0,ink);
  for(let i=0;i<3;i++)box(0,.119,-.155+.074*i,.257,.023,.035,edge);
  box(0,0,-.187,.306,.258,.042,leather);box(0,.130,-.188,.060,.027,.041,wornBrass);
  if(mail)prism(mesh,0,0,.163,.116,.113,.107,.103,.15,'#83949f',8,0,'#a3afb5');
 }
}
function canonicalEquipment(kind,flags){
 const key=kind+'|'+Number(flags.short)+Number(flags.lit)+Number(flags.detail)+Number(flags.opened);
 let faces=gearMeshCache.get(key);
 if(faces)return faces;
 faces=[];
 const tri=(a,b,c,color)=>faces.push([a,b,c,color]);
 const quad=(a,b,c,d,color)=>{tri(a,b,c,color);tri(a,c,d,color);};
 const box=(x,y,z,w,d,h,color,yaw=0)=>{
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const corners=height=>[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([a,b])=>[x+c*a-s*b,y+s*a+c*b,height]);
  const a=corners(z),b=corners(z+h);
  quad(...b,color);quad(a[3],a[2],a[1],a[0],shade(color,-.21));
  for(let i=0;i<4;i++){const j=(i+1)%4;quad(a[i],a[j],b[j],b[i],shade(color,i===0?-.13:i===1?-.03:-.08));}
 };
 sculptEquipment({tri,quad,box},kind,flags.short,flags.lit,flags.detail,flags.opened);
 gearMeshCache.set(key,faces);
 return faces;
}
const equipCross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const equipUnit=(x,fallback)=>{
 const n=x?.length===3?Math.hypot(...x):0;return Number.isFinite(n)&&n>.0001?x.map(v=>v/n):fallback;
};
function equipmentAxes(yaw,axis,right){
 const z=equipUnit(axis,[0,0,1]),r=equipUnit(right,[Math.cos(yaw),Math.sin(yaw),0]);
 let y=equipUnit(equipCross(z,r),null);
 if(!y)y=equipUnit(equipCross(z,Math.abs(z[2])>.75?[0,1,0]:[0,0,1]),[0,1,0]);
 const x=equipCross(y,z);
 return {vector:(p,scale)=>[0,1,2].map(i=>scale*(p[0]*x[i]+p[1]*y[i]+p[2]*z[i]))};
}
export function addFlyingClassProp(mesh,shot,height,time=0){
 const kind=shot.thrownKind==='furn_basket'?'furn_basket':classPropKind(shot.thrownKind);if(!kind)return false;
 const yaw=Math.atan2(shot.vy??0,shot.vx??1);
 const axis=kind==='classHubcap'?[.18*Math.sin(time*11),.18*Math.cos(time*11),1]:
  [Math.cos(yaw),Math.sin(yaw),shot.arrowSlope??0];
 return addEquipmentModel(mesh,kind,{origin:[shot.x,shot.y,height],yaw:kind==='classHubcap'?yaw+time*18:yaw,axis,scale:1,detail:true});
}
export function addFlyingArrow(mesh,shot,height){
 const yaw=Math.atan2(shot.vy??0,shot.vx??1);
 const pitch=Math.atan(shot.arrowSlope??0);
 const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const length=shot.modelLength??(shot.w?.ammo==='bolts'||shot.ammo==='bolts'?.27:.43);
 const at=(along,side,up)=>{
  const forward=along*cp-up*sp;
  return [shot.x+c*forward-s*side,shot.y+s*forward+c*side,height+along*sp+up*cp];
 };
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
 const shaft=-.064;
 for(let i=0;i<4;i++){
  const [u,v]=corners[i],[a,b]=corners[(i+1)%4];
  mesh.quad(at(-length,u*.005,v*.005),at(shaft,u*.005,v*.005),
   at(shaft,a*.005,b*.005),at(-length,a*.005,b*.005),i<2?'#ad7847':'#755034');
  mesh.tri(at(0,0,0),at(shaft,u*.015,v*.010),at(shaft,a*.015,b*.010),i<2?'#bec5c2':'#727d80');
 }
 for(const angle of [0,2.0944,4.1888]){
  const u=Math.cos(angle),v=Math.sin(angle);
  mesh.quad(at(-length,u*.006,v*.006),at(-length+.012,u*.023,v*.023),
   at(-length+.067,u*.019,v*.019),at(-length+.091,u*.006,v*.006),'#e0d3b7');
 }
}

export function addEquipmentModel(mesh,key,{origin=[0,0,0],yaw=0,axis=[0,0,1],right=null,scale=1,short=false,lit=false,detail=true,opened=false,fit=null,dynamicString=false,heated=false,oiled=false,heatClock=0,propReach=0}={}){
 const kind=Object.hasOwn(equipmentAliases,key)?equipmentAliases[key]:typeof key==='string'&&/^scroll(?::|Media)/.test(key)?'spellScroll':typeof key==='string'&&/^spellCard:/.test(key)?'spellCard':key;
 if(kind==='furn_basket'){
  if(!(scale>0)||!Number.isFinite(scale+yaw+origin[0]+origin[1]+origin[2]))return false;
  const c=Math.cos(yaw)*scale,s=Math.sin(yaw)*scale,at=([x,y,z])=>[origin[0]+c*x-s*y,origin[1]+s*x+c*y,origin[2]+scale*z];
  if(addWayfarerHeldBasket(mesh,at))return true;
  // Low-detail fallback only if the authored mesh isn't loaded yet.
  const ring=(i,r,z)=>at([Math.cos(i*Math.PI/5)*r,Math.sin(i*Math.PI/5)*r,z]);
  for(let i=0;i<10;i++){const a=ring(i,.17,-.18),b=ring(i+1,.17,-.18),c=ring(i+1,.24,.11),d=ring(i,.24,.11),ink=i%2?'#af8b52':'#987441';
   mesh.tri(a,b,c,ink);mesh.tri(a,c,d,ink);mesh.tri(at([0,0,-.18]),b,a,'#8c6a3a');mesh.tri(d,c,ring(i+1,.215,.083),'#d8b570');mesh.tri(d,ring(i+1,.215,.083),ring(i,.215,.083),'#d8b570');
   for(let j=1;j<6;j++){const f=j/6,r=.17+.07*f,z=-.18+.29*f;mesh.tri(ring(i,r,z),ring(i+1,r,z),ring(i+1,r+.001,z+.012),'#b99c66');mesh.tri(ring(i,r,z),ring(i+1,r+.001,z+.012),ring(i,r+.001,z+.012),'#b99c66');}
  }return true;
 }
 if(!equipmentKinds.has(kind)||!(scale>0)||!Number.isFinite(scale+yaw+origin[0]+origin[1]+origin[2]))return false;
 const {vector}=equipmentAxes(yaw,axis,right);
 const at=p=>vector(p,scale).map((v,i)=>v+origin[i]);
 if(addClassPropModel(mesh,kind,at,{reach:propReach}))return true;
 if(!fieldTool(mesh,kind,at,short)&&!addWayfarerEquipment(mesh,kind,at,{short,lit,detail,opened,fit,dynamicString}))
  for(const [a,b,c,color] of canonicalEquipment(kind,{short,lit,detail,opened}))mesh.tri(at(a),at(b),at(c),color);
 // Small bounded flame tongues follow the blade/striking head in local
 // equipment coordinates, not the actor center or a persistent world decal.
 if(oiled&&!heated){
  const edge=kind==='dagger'?.18:.30;
  mesh.tri(at([-.035,.017,edge*.25]),at([.035,.019,edge*.25]),at([.012,.019,edge]),'#b5a56c');
 }
 if(heated){
  const tip=['polearm','spear','halberd','quarterstaff','greatclub'].includes(kind)?.52:kind==='dagger'||kind==='knife'?.19:.30;
  for(let i=0;i<(detail?4:2);i++){
   const angle=i*2.399+heatClock*11,j=.025*Math.sin(heatClock*27+i*3),z=tip*(.55+.15*i);
   const x=.027*Math.cos(angle),y=.027*Math.sin(angle),r=.019;
   mesh.tri(at([x-r,y,z-.047]),at([x+r,y,z-.047]),at([x+j,y+.017,z+.075+j]),i%2?'#ffd38b':'#f57e35');
   mesh.tri(at([x,y-r,z-.035]),at([x,y+r,z-.035]),at([x+j,y+.012,z+.048]),'#ffae52');
  }
 }
 return true;
}
export function workUsesEquipment(work,kind){
 if(!kind||!work)return false;
 return work.tool===kind||work.tool==='axe'&&kind==='hatchet'||
  (work.container===kind&&(work.cargo==='water'&&kind==='bucket'||work.cargo==='dirtBucket'&&kind==='dirtBucket'));
}
function isPortableLightKind(kind){return ['handTorch','lantern','furn_handTorch','furn_lantern'].includes(kind);}
function drawBeltLight(mesh,kind,mount,yaw,scale,lit,detail){
 const out=equipUnit(mount.out,[-Math.sin(yaw),Math.cos(yaw),0]);
 const up=equipUnit(mount.up,[0,0,1]),forward=equipUnit(mount.forward,[Math.cos(yaw),Math.sin(yaw),0]);
 const lantern=kind==='lantern'||kind==='furn_lantern';
 const offset=(lantern?.090:.054)*scale;
 const origin=mount.contact.map((v,i)=>v+out[i]*offset);
 const axis=lantern?up:up.map((v,i)=>v+.18*out[i]+.25*forward[i]);
 // The short leather loop itself joins the worn surface to the shaft or
 // handle. Its cross section is actual geometry rather than a floating glow.
 const strap=(p,a,b)=>p.map((v,i)=>v+forward[i]*a*scale+up[i]*b*scale);
 for(const h of [-.015,.015]){
  const a=strap(mount.contact,-.016,h),b=strap(mount.contact,.016,h),
        c=strap(origin,.016,h),d=strap(origin,-.016,h);
  mesh.quad(a,b,c,d,'#634a32');
 }
 for(const f of [-.016,.016])mesh.quad(strap(mount.contact,f,-.015),strap(origin,f,-.015),strap(origin,f,.015),strap(mount.contact,f,.015),'#523a27');
 addEquipmentModel(mesh,kind,{origin,axis,right:out,yaw,scale,lit,detail,fit:detail?'belt':null});
}
export function actorEquipment(o,time=0){
 const grip=o.role>=2?realmHandPresentation(o):null;
 const tool=grip?[grip.main,grip.off].find(h=>h?.slot==='tool')?.item:visibleWorkEquipment(o);
 const light=!o.ghost&&['handTorch','lantern'].includes(o.portableLight?.kind)&&['hand','belt'].includes(o.portableLight?.mode)?o.portableLight:null;
 const weaponSide=grip?(grip.off?.slot==='weapon'&&grip.main?.slot!=='weapon'?'off':'main'):
  o.weaponHand==='off'&&!o.auxWeapon&&!realmTwoHanded(o.weapon)?'off':'main';
 const model=h=>h&&['tool','pack','weapon','auxWeapon','shield','light','classProp'].includes(h.slot)?h.model??h.item:null;
 let main=grip?model(grip.main):o.packPose?.hand||tool||(weaponSide==='main'?o.weapon:null)||o.watch?.issued||null;
 let off=grip?(grip.main&&grip.off&&grip.off.slot===grip.main.slot?null:model(grip.off)):
  o.auxWeapon||(weaponSide==='off'?o.weapon:null)||(o.offhand==='woodShield'?'woodShield':light?.mode==='hand'?light.kind:null);
 if((o.spellMediaHand??o.spellMediaDraw?.held?.length??0)>0){if(main==='spellDeck'&&!off)off='spellCard';else if(off==='spellDeck'&&!main)main='spellCard';}
 const hip=o.hipWeapon??null,back=o.backWeapon??null,body=o.packPose?.body??null,pack=o.packPose?.back??null;
 const holstered=(Array.isArray(o.toolPose)?o.toolPose:['hatchet','pick','shovel'].filter(k=>o.gearEquipped?.[k]))
  .filter(k=>earthVisualKinds.has(k)&&k!==tool).slice(0,3);
 const wornCargo=o.wornCargo??Object.fromEntries(['back','hip'].flatMap(k=>o.carriedSlots?.[k]?[[k,o.carriedSlots[k]]]:[]));
 return {main,off,weaponSide,heatMain:grip?.main?.heatUntil>time,heatOff:grip?.off?.heatUntil>time,oilMain:grip?.main?.oilUntil>time,oilOff:grip?.off?.oilUntil>time,hip,back,body,pack,holstered,wornCargo,light,beltLight:light?.mode==='belt'?light.kind:null,lit:!!light&&light.litUntil>time};
}
// The fixed camera hides the torso, so only draw items actually in the
// player's hands. They exist in the same camera-space scene, not as UI icons.
export function addFirstPersonEquipment(mesh,o,cam,view,time,worldTime=time,seed=0){
 if(o.hp<=0||o.dead||o.rescue||o.ghost||o.rest?.settled)return false;
 const e=actorEquipment(o,worldTime),yaw=Math.atan2(view.s,view.c);
 const cue=o.presentation?o.presentation.cue:o.combatCue,clock=attackAnimationClock(cue,o.presentation?.time??time);
 const active=cue&&clock>=cue.start-.03&&clock<cue.end,guard=o.guardHeld||(o.guardUntil??0)>time;
 const melee=active&&cue.kind==='melee'&&!cue.kick,u=melee?minmax((clock-cue.start)/Math.max(.08,cue.end-cue.start),0,1):0;
 const combo=melee?meleeComboPose(cue,clock):null;
 const arc=combo&&cue.style?combo.drive*combo.weight*(combo.stab?.31:.19):combo?Math.sin(combo.cut*Math.PI)*.19:melee?Math.sin(u*Math.PI)*.19:guard?.13:0;
 const swing=combo?Math.sin(combo.phase):melee?ratio(u,-.6,1):0;
 const vertical=cam.h3??0,drift=Math.sin(o.gait??0)*(o.stride??0)*.015;
 const aspect=Math.max(.38,Math.min(1,(cam.w??1)/(cam.h??1)*1.55)),cp=view.cp??1,sp=view.sp??0;
 const {visual}=humanVisual(o,seed)??{},handInk=visual?.skin??'#c09070';
 const sleeve=o.armor==='armor'?'#77878c':o.armor==='robes'?'#655187':o.armor==='leathers'?'#77543d':'#735444';
 const modelPoint=(reach,across,down)=>{
  const along=reach*cp-down*sp;
  return [cam.x+view.c*along-view.s*across,cam.y+view.s*along+view.c*across,vertical+reach*sp+down*cp];
 };
 const glove=(target,side)=>{
  const lower=modelPoint(.346,side*.413*aspect,-.452);
  const join=[target[0]-view.c*.070-view.s*side*.020,target[1]-view.s*.070+view.c*side*.020,target[2]-.027];
  workBeam(mesh,lower,join,.099,.091,sleeve,-view.s,view.c);
  workBeam(mesh,join,target,.083,.083,handInk,-view.s,view.c);
  jewel(mesh,target[0],target[1],target[2]-.036,.048,.042,.079,handInk,5,yaw);
 };
 const kick=kickMotion(cue,clock);
 if(kick){
  const heel=modelPoint(.45+.37*kick.extend,-.14,-.60+.26*kick.lift),toe=modelPoint(.60+.37*kick.extend,-.14,-.59+.26*kick.lift);
  workBeam(mesh,heel,toe,.115,.10,'#494242',-view.s,view.c);
 }
 let drawn=false;
 const work=!active&&!guard?sampleActorWork(o,o.presentation?.time??worldTime):null;
 if(work){
  const place=(a,b,h)=>modelPoint(.65+b*.75,a*aspect,-.74+h*.67);
  for(const [i,side] of [[0,-1],[1,1]])glove(place(...work.hands[i]),side);
  addActorWorkGear(mesh,work,place,.76,yaw);
  drawn=true;
 }
 for(const [kind,side] of [[work&&(work.grip==='both'||work.grip==='main'||workUsesEquipment(work,e.main)||work.kind!=='carry'&&!(o.role>=2))?null:e.main,1],
                         [work&&(work.grip==='both'||work.grip==='off')?null:e.off,-1]]){
  if(!kind)continue;
  const wielding=side===(e.weaponSide==='off'?-1:1);
  const reach=.88+(wielding?arc:0),across=((side===1?.270:-.292)+(wielding?drift+swing*side*.15:0))*aspect;
  const down=-.345+arc+drift*.5+(wielding&&combo&&cue.style ? .12*combo.blend*Math.sin(combo.pitch):0);
  const origin=modelPoint(reach,across,down);
  const packs=['sack','bag','backpack','lantern','bucket','dirtBucket'].includes(kind);
  const tipped=kind==='crossbow'||kind==='ballista'||kind==='book'&&active;
  const swordGuard=kind==='sword'&&e.off==='woodShield';
  const heldAxis=tipped?[view.c,view.s,.28]:packs?[view.c*.11,view.s*.11,1]:[view.c*(melee?.89:.39)-view.s*swing,view.s*(melee?.89:.39)+view.c*swing,1-(melee?.57*u:0)];
  const strike=melee?Math.sin(u*Math.PI)**2:0;
  const guardAxis=[view.c*.19+view.s*.80,view.s*.19-view.c*.80,.56];
  let axis=swordGuard?guardAxis.map((v,i)=>ratio(strike,v,heldAxis[i])):heldAxis;
  if(wielding&&combo&&cue.style){
   const a=meleeVisualHeading(o,cue,clock)+combo.phase,c=Math.cos(combo.pitch);
   axis=axis.map((v,i)=>ratio(combo.blend,v,[Math.cos(a)*c,Math.sin(a)*c,Math.sin(combo.pitch)][i]));
  }
  const propActive=active&&cue.propItem===kind&&combo&&clock>=cue.impact&&clock<=cue.contactEnd;
  if(propActive){const a=meleeVisualHeading(o,cue,clock)+combo.phase;axis=[Math.cos(a),Math.sin(a),0];}
  const item=addEquipmentModel(mesh,kind,{origin,yaw,axis,right:kind==='woodShield'?[view.s,-view.c,0]:[-view.s,view.c,0],scale:packs?.69:.71,propReach:propActive?Math.max(.3,cue.propReach-.35)/.71:0,lit:e.lit&&e.light?.kind===kind,heated:side>0?e.heatMain:e.heatOff,oiled:side>0?e.oilMain:e.oilOff,heatClock:time,opened:['book','parchmentRoll','spellScroll'].includes(kind)&&active,detail:true});
  if(item){
   drawn=true;
   const grip=kind==='book'?[origin[0]+view.c*.055,origin[1]+view.s*.055,origin[2]-.062]:origin;
   if(!work)glove(grip,side);
   if(side===1&&!e.off&&realmTwoHanded(kind)){
    const support=tipped?.13:.071,unit=equipUnit(axis,[0,0,1]);
    glove(origin.map((v,j)=>v+unit[j]*support),-1);
   }
  }
 }
 return drawn;
}

export function drawEntrancePlaque(ctx,sign,x,y,zoom,offset=0){
 const font=Math.max(9,Math.min(14,zoom*.31)),text=sign.label;
 ctx.save();ctx.font='700 '+font+'px system-ui';ctx.textAlign='center';
 const width=Math.max(text.length*font*.54,ctx.measureText?.(text)?.width??0)+9,height=font+5;
 const yy=y+offset;
 if(offset){
  ctx.strokeStyle='#c9a77a';ctx.lineWidth=1.35;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,yy);ctx.stroke();
 }
 ctx.fillStyle='#34251d';ctx.fillRect(x-width*.5,yy-height*.5,width,height);
 ctx.strokeStyle='#b38e58';ctx.lineWidth=1;ctx.strokeRect(x-width*.5+.5,yy-height*.5+.5,width-1,height-1);
 ctx.textBaseline='middle';ctx.fillStyle='#f8e6be';ctx.fillText(text,x,yy+.25);
 if(sign.notice){
  const w=Math.max(sign.notice.length*font*.54,ctx.measureText?.(sign.notice)?.width??0)+9,v=yy+height+.5;
  ctx.fillStyle='#34251d';ctx.fillRect(x-w*.5,v-height*.5,w,height);
  ctx.strokeStyle='#b38e58';ctx.strokeRect(x-w*.5+.5,v-height*.5+.5,w-1,height-1);
  ctx.fillStyle='#f8e6be';ctx.fillText(sign.notice,x,v+.25);
 }
 ctx.restore();
}

export {architectureFurnishings};
// Wrought cage: the panes are warm only while the lantern is lit.
function lanternHardware(box,x,y,z,w,d,t,warm=false){
 const iron='#554d42',glass=warm?'#ffe2a0':'#6f817a';
 box(x,y,z,w,d,t*.16,iron,Math.PI/4);
 box(x,y,z+t*.16,w*.63,d*.63,t*.64,glass,Math.PI/4);
 for(const a of [-1,1])for(const b of [-1,1])
  box(x+a*w*.32,y+b*d*.32,z+t*.10,w*.16,d*.16,t*.71,iron);
 box(x,y,z+t*.80,w,d,t*.13,iron,Math.PI/4);
 box(x,y,z+t*.93,w*.66,d*.66,t*.16,'#7a664c',Math.PI/4);
}
function torchHardware(box,x,y,z,w,d,t,warm=false){
 box(x,y,z,w*.33,d*.35,t*.89,'#75513a');
 box(x,y,z+t*.77,w*.62,d*.66,t*.14,'#82705f',Math.PI/4);
 box(x,y,z+t*.88,w*.65,d*.67,t*.11,warm?'#f8ae59':'#382b27',Math.PI/4);
}
export function addPortableLightModel(mesh,o,h,light){
 if(!light||!Number.isFinite(o.x+o.y+h))return false;
 const hand=light.mode==='hand',belt=!hand,angle=actorForward(o);
 const box=localBoxes(mesh,o.x,o.y,h,angle);
 if(light.kind==='handTorch'){
  const z=belt?.27:.66;
  torchHardware(box,hand?.22:-.06,hand?-.28:-.22,z,.17,.16,belt?.24:.44,true);
 }else if(light.kind==='lantern'){
  const x=hand?.24:-.04,y=hand?-.29:-.24,z=belt?.25:.53;
  lanternHardware(box,x,y,z,.16,.16,.22,true);
  box(x,y,z+.25,.09,.036,.041,'#765a3d');
 }else return false;
 return true;
}
export function drawPortableLightModel(ctx,o,x,y,scale,light){
 if(!light||!Number.isFinite(x+y+scale))return false;
 const a=actorForward(o),u=light.mode==='hand'?.25:-.055,v=light.mode==='hand'?-.31:-.235;
 const cx=x+(u*Math.cos(a)-v*Math.sin(a))*scale,cy=y+(u*Math.sin(a)+v*Math.cos(a))*scale;
 const width=Math.max(1.8,scale*.12);
 ctx.save();ctx.translate(cx,cy);ctx.rotate(a);
 ctx.fillStyle='#3d3126';ctx.fillRect(-width*.5,-width*.56,width,width*1.23);
 ctx.fillStyle=light.kind==='lantern'?'#ffe6a1':'#ff9f49';
 ctx.fillRect(-width*.24,-width*.30,width*.53,width*.57);
 ctx.restore();return true;
}
export function drawPlacedLightModelFlat(ctx,entry,scale){
 const {kind,w,d,ink,trim}=entry;
 if(!['standingTorch','wallSconce','lanternPost'].includes(kind))return false;
 const W=Math.max(w*scale,2.6),D=Math.max(d*scale,2.6);
 ctx.fillStyle=trim;ctx.fillRect(-W*.5,-D*.5,W,D);
 ctx.fillStyle=ink;ctx.fillRect(-W*.23,-D*.33,W*.46,D*.66);
 if(kind==='wallSconce'){
  ctx.fillStyle='#745d4a';ctx.fillRect(-W*.73,-D*.31,W*.29,D*.62);
 }else if(kind==='lanternPost'){
  ctx.strokeStyle='#a18c62';ctx.lineWidth=Math.max(1,scale*.04);ctx.strokeRect(-W*.31,-D*.31,W*.62,D*.62);
 }
 return true;
}

function drawFixture(box,o){
 drawFurnitureParts(box,o,shade);
}
function furnitureBoxes(box,o){
 const a=Number.isFinite(o.angle)?o.angle:0;
 if(a===0)return box;
 const c=Math.cos(a),s=Math.sin(a);
 return (x,y,z,w,d,h,ink,turn=0)=>{
  const u=x-o.x,v=y-o.y;
  box(o.x+u*c-v*s,o.y+u*s+v*c,z,w,d,h,ink,turn+a);
 };
}
// The translucent placement preview builds exactly the same pieces of geometry
// as the solid fixture shown after the server accepts a placement.
export function addFurnitureModel(mesh,o,h){
 if(!o||!Number.isFinite(o.x+o.y+h+o.w+o.d+o.t))return false;
 if(addWayfarerFixture(mesh,o,o.x,o.y,h+(o.z??0),o.angle??0))return true;
 const box=localBoxes(mesh,o.x,o.y,h,Number.isFinite(o.angle)?o.angle:0);
 drawFixture(box,{...o,x:0,y:0,z:o.z??0});
 return true;
}
function addMountedSconce(box,b,exterior,cutaway=false,mesh=null,h=0){
 const lamp=buildingSconce(b,exterior);
 if(!lamp)return;
 // Canvas uses a wooden backing post; a cutaway keeps the short section
 // of entrance jamb that actually supports the exterior lamp.
 if(lamp.post||exterior&&cutaway)
  box(lamp.wallX,lamp.y,.018,.079,.09,lamp.post?.84:.98,'#76523b');
 const a=Number.isFinite(b.angle)?b.angle:(b.facing??0)*Math.PI/2;
 const at=localFaces(mesh,b,h,a);
 const [x,y,z]=at([lamp.x,lamp.y,lamp.z??0]);
 if(!addWayfarerFixture(mesh,lamp,x,y,z,a+(lamp.angle??0)))drawFixture(furnitureBoxes(box,lamp),lamp);
}
function interiorStuff(box,b,story,plan,mesh,h=0,view=null,structure=true){
 if(story===0)addMountedSconce(box,b,false,false,mesh,h);
 const a=Number.isFinite(b.angle)?b.angle:(b.facing??0)*Math.PI/2,at=localFaces(mesh,b,h+story*2,a);
 for(const prop of architectureFurnishings(b,story,plan)){
  const start=mesh?.values?.length,[x,y,z]=at([prop.x,prop.y,prop.z??0]);
  if(prop.kind==='noticeBoard'){
   const parts=furnitureBoxes(box,prop);
   drawFixture(parts,prop);
   drawNoticePosterParts(parts,prop,b.noticePosterStages??noticePosterStages(b));
  }else if(!addWayfarerFixture(mesh,prop,x,y,z,a+(prop.angle??0)))drawFixture(furnitureBoxes(box,prop),prop);
  mesh?.contactPart?.('furniture',prop.id,start);
 }
 if(structure)interiorStructure(box,b,story,plan,view);
}
function interiorStructure(box,b,story,plan,view){
 if(plan){
  if(plan.screen){const q=plan.screen;box(q.u,(q.v0+q.v1)/2,0,.09,q.v1-q.v0,.72,'#936b50');}
  for(const q of plan.partitions?.find(w=>w.floor===story)?.segments??[]){
   const len=Math.hypot(q.u1-q.u0,q.v1-q.v0);
   if(len>.01){
    const u=(q.u0+q.u1)*.5,v=(q.v0+q.v1)*.5,a=Math.atan2(q.v1-q.v0,q.u1-q.u0);
    const height=view?.fullHeight?1.81:1.08;
    box(u,v,0,len,.095,height,'#94704d',a);
    box(u,v,height-.03,len,.115,.07,'#684b35',a);
   }
  }
  if(b.type==='tavern'&&story===1)for(const r of plan.tavernRooms??[]){
   const height=view?.fullHeight?1.69:1.02,open=view?.tavernRoom===r.id,width=r.gap*2-.025;
   box(open?r.u-r.gap:r.u,open?r.hallV-width/2:r.hallV,.02,width,.075,height,'#795536',open?Math.PI/2:0);
   box(open?r.u-r.gap:r.u+r.gap-.09,open?r.hallV-width+.08:r.hallV+.065,.48,.06,.06,.08,'#ddbb75');
  }
  for(const r of plan.ramps){
   if(r.lower!==story&&r.lower+1!==story)continue;
   const up=r.lower===story,step=(r.to-r.from)/8,y=r.v,base=up?0:-1.74;
   for(let i=0;i<8;i++){
    const col=i===0?'#e4bb77':up?(i%2?'#96714e':'#aa825a'):(i%2?'#695748':'#7e6450');
    box(r.from+step*(i+.5),y,base+i*.245,Math.abs(step)+.015,r.half*2,.17,col);
   }
   for(const q of [-1,1]){
    const first=up?.10:0;
    for(let i=up?0:6;i<8;i+=2)box(r.from+step*(i+.45),y+q*(r.half+.019),base+i*.245+first,.060,.055,.35,'#8e684a');
   }
  }

 }
}
function localFaces(mesh,b,h,a){
 const cos=Math.cos(a),sin=Math.sin(a);
 return ([x,y,z])=>[b.x+x*cos-y*sin,b.y+x*sin+y*cos,h+z];
}
function addSignHardware(box,b){
 const sign=entranceSign(b);
 if(!sign)return;
 const {u,v,z,width}=sign,metal='#655347';
 // A short wrought bracket attached to the entrance post, with a painted
 // double-sided plank hanging below the arm.
 box(u-.07,v,z+.16,.25,.055,.060,metal);
 for(const d of [-1,1])box(u+.035,v+d*width*.32,z+.084,.025,.029,.107,metal);
 box(u+.035,v,z-.074,.065,width,.168,'#533b2b');
 if(sign.notice){
  for(const d of [-1,1])box(u+.035,v+d*width*.28,z-.154,.027,.028,.055,metal);
  box(u+.035,v,z-.274,.067,Math.max(width,.59),.146,'#644223');
 }
}
function deck(mesh,at,poly,h,t,c){
 for(let i=0;i<poly.length;i++){
  const [x,y]=poly[i],[u,v]=poly[(i+1)%poly.length],top=h+t;
  mesh.tri(at([0,0,top]),at([x,y,top]),at([u,v,top]),shade(c,.08));
  mesh.quad(at([x,y,h]),at([u,v,h]),at([u,v,top]),at([x,y,top]),shade(c,-.08));
 }
}
function edgeBox(box,x,y,u,v,h,t,color,width=.12){
 const length=Math.hypot(u-x,v-y);
 if(length<=.025)return;
 box((x+u)/2,(y+v)/2,h,length+.012,width,t,color,Math.atan2(v-y,u-x));
}
function shell(box,poly,story,h,t,wall,timber,v,cutaway=false,windows=[]){
 for(let i=0;i<poly.length;i++){
  const [x,y]=poly[i],[u,k]=poly[(i+1)%poly.length];
  const front=i===0,back=x<-.001&&u<-.001;
  const short=cutaway&&!back,high=short?(front?.18:.22):t,color=shade(wall,((i+v)%3-1)*.046);
  const window=windows.find(q=>Math.abs(y-k)<.001&&Math.abs(y-q.v)<.002);
  if(window){
   const lo=Math.min(x,u),hi=Math.max(x,u),{from,to,bottom,top}=window;
   if(from>lo)edgeBox(box,lo,y,from,y,h,t,color);
   if(hi>to)edgeBox(box,to,y,hi,y,h,t,color);
   edgeBox(box,from,y,to,y,h,bottom,color);
   edgeBox(box,from,y,to,y,h+top,Math.max(.09,t-top),color);
   for(const x of [from,to])box(x,y,h+bottom,.067,.14,top-bottom,timber);
   edgeBox(box,from,y,to,y,h+bottom-.028,.06,timber,.18);
   edgeBox(box,from,y,to,y,h+top-.025,.06,timber,.15);
  }else if(front&&story===0){
   const side=Math.min(.47,Math.max(0,k-.032));
   edgeBox(box,x,y,u,-side,h,high,color);
   edgeBox(box,x,side,u,k,h,high,color);
   if(!cutaway){const top=windows.length?1.22:.89;edgeBox(box,x,-side,u,side,h+top,.16,timber);}
  }else edgeBox(box,x,y,u,k,h,high,color);
  if(!cutaway&&(i%2===0||poly.length===4)){
   box(x,y,h,.102,.102,t,shade(timber,i%2?.09:-.06));
  }
  if(!cutaway&&story>=0&&!front&&!window&&Math.hypot(x-u,y-k)>.49){
   const dx=(u-x),dy=(k-y),len=Math.hypot(dx,dy),angle=Math.atan2(dy,dx),xx=(x+u)*.5+dy/len*.063,yy=(y+k)*.5-dx/len*.063;
   box(xx,yy,h+.49,.26,.056,.32,timber,angle);
   box(xx+dy/len*.034,yy-dx/len*.034,h+.528,.175,.04,.216,'#a29679',angle);
  }
 }
}
const hipRoofs=new Set(['pavilion','kiln','mill','buttress','turf','lowhip','halfhip']);
function pitchedRoof(mesh,at,box,w,d,z,style,snow,detail){
 const {roof,material,covering}=style,e=.09,rx=w+e,ry=d+e;
 const tint=mixColor(style.tiles,'#edf0e9',minmax(snow,0,1)*.57);
 const shed=roof==='lean'||roof==='shed';
 const H=({cruck:.91,thatch:.76,jetty:.66,turf:.37,hall:.57,castle:.53,lean:.34,shed:.34,
  lowhip:.45,halfhip:.66,clerestory:.82,stepped:.59,cross:.69,double:.86,turret:.65,lobby:.86,wealden:.80})[roof]??.66;
 const r=hipRoofs.has(roof)?({pavilion:.16,kiln:.34,lowhip:.60,halfhip:.74})[roof]??.60:1;
 const ridgeZ=shed?0:H,center=roof==='lobby'?-.13*d:0;
 const P=(u,v,h)=>[u,v,h];
 const quad=(a,b,c,d,col)=>mesh.quad(at(a),at(b),at(c),at(d),col);
 const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const face=(a,b,c,d,ink)=>{
  quad(a,b,c,d,ink);
  if(!detail)return;
  const courses=covering==='thatch'?6:5;
  for(let j=1;j<=courses;j++){
   const f=j/(courses+1),left=lerp(a,d,f),right=lerp(b,c,f),right2=lerp(b,c,f+.027),left2=lerp(a,d,f+.027);
   const lift=p=>[p[0],p[1],p[2]+.006];
   quad(lift(left),lift(right),lift(right2),lift(left2),shade(ink,covering==='thatch'?.12:-.15));
   if(covering==='tile'||covering==='slate'||covering==='shingle'){
    for(let k=0;k<3;k++){const q=(k+.45+(j%2)*.36)/3.5,v0=lerp(left,right,q),v1=lerp(left2,right2,q);
     const v2=lerp(v1,lerp(d,c,q),.14);
     quad(lift(v0),lift([v0[0]+.018,v0[1],v0[2]]),lift([v2[0]+.018,v2[1],v2[2]]),lift(v2),shade(ink,-.16));}
   }
  }
 };
 const a=P(-rx,-ry,z+(shed?H:0)),b=P(rx,-ry,z+(shed?H:0)),c=P(rx,ry,z),sw=P(-rx,ry,z);
 const lo=P(-rx*r,center,z+ridgeZ),hi=P(rx*r,center,z+ridgeZ);
 if(shed)face(a,b,c,sw,tint);
 else{
  face(a,b,hi,lo,shade(tint,.06));face(c,sw,lo,hi,shade(tint,-.09));
  for(const [j,x,y,m] of [[-1,sw,a,lo],[1,b,c,hi]])
   mesh.tri(at(x),at(y),at(m),r!==1?shade(tint,-.04):shade(style.wall,-.10));
  if(detail)box(0,center,z+H-.012,rx*r*2+.036,.047,.038,shade(tint,.15));
 }
 if(detail)for(const v of [-1,1]){
  const ht=z+(shed&&v===-1?H:0);
  edgeBox(box,-rx,v*ry,rx,v*ry,ht-.046,.052,shade(tint,-.19),.039);
 }
 if(['cross','double','wealden'].includes(roof)){
  const wingX=roof==='wealden'?[-rx*.65,rx*.65]:roof==='double'?[-rx*.46,rx*.48]:[rx*.36];
  for(const u of wingX){
   const q=rx*(wingX.length===1?.44:.31),edge=ry*1.03,base=z+H*.35,top=z+H*1.06;
   mesh.tri(at([u-q,edge,z-.04]),at([u+q,edge,z-.04]),at([u,edge,top]),shade(style.wall,.02));
   for(const side of [-1,1]){
    quad([u,edge,top],[u+side*q,edge,base],[u+side*q,.12*d,base],[u,.12*d,top],shade(tint,side*.12));
    if(detail)edgeBox(box,u+side*q,edge,u,edge,base-.03,.052,'#615043',.038);
   }
  }
 }
 if(roof==='clerestory'){
  box(0,0,z+H*.70,w*1.06,d*.39,H*.38,style.wall);
  box(0,0,z+H*1.07,w*1.12,d*.50,.073,shade(tint,-.06));
  if(detail)for(const side of [-1,1])for(const t of [-.36,0,.36])box(t*w,side*d*.20,z+H*.82,.15,.027,.13,'#463e36');
 }
 if(roof==='stepped'){
  for(const end of [-1,1])for(let j=0;j<4;j++)
   box(end*w*1.06,0,z+j*H*.24,.12,2*d*(1-j*.24),H*.24+.035,shade(style.wall,j*.044-.07));
 }
 if(roof==='turret'){
  box(-w*.66,d*.54,z-.49,.37,.36,1.31,shade(style.wall,-.11));
  for(let i=0;i<4;i++)box(-w*.66,d*.54,z+.82+i*.10,.55-i*.11,.54-i*.11,.12,shade(tint,i*.06));
 }
 // Hall-houses use a louvre rather than an anachronistically universal chimney.
 if(['forge','kiln','lobby','stepped','jetty'].includes(roof)){
  const tall=roof==='kiln'?.82:.55;
  box(-.44*w,-.26*d,z+H*.52,.22,.24,tall,shade(style.wall,-.23));
  box(-.44*w,-.26*d,z+H*.52+tall,.28,.29,.077,shade(style.wall,.13));
 }else if(['hall','wealden','cruck'].includes(roof)){
  box(-.27*w,center,z+H-.031,.22,.23,.14,shade(material==='frame'?'#594634':style.wall,-.12));
  box(-.27*w,center,z+H+.099,.29,.29,.055,tint);
 }
}
function roofModel(mesh,at,box,poly,w,d,z,style,snow,detail){
 const {roof,wall,tiles}=style,roofColor=mixColor(tiles,'#edf0e9',minmax(snow,0,1)*.56);
 if(roof==='crenel'){
  deck(mesh,at,poly.map(([x,y])=>[x*1.09,y*1.11]),z,.19,shade(wall,-.22));
  for(let i=0;i<poly.length;i++){
   const [x,y]=poly[i],[u,w]=poly[(i+1)%poly.length];
   const n=Math.max(1,Math.round(Math.hypot(x-u,y-w)/.31));
   for(let j=0;j<n;j++){const t=(j+.5)/n;box(x+(u-x)*t,y+(w-y)*t,z+.19,.16,.16,.29,shade(wall,j%2?.09:.02));}
  }
  return;
 }
 pitchedRoof(mesh,at,box,w,d,z,style,snow,detail);
 if(roof==='schoolbell'){
  // Small open timber belfry above the front gable.
  const u=w*.64,z0=z+.50;
  box(u,0,z0,.43,.36,.08,'#6c5142');
  for(const a of [-1,1])for(const b of [-1,1])box(u+a*.16,b*.13,z0+.07,.047,.047,.35,'#8b704f');
  box(u,0,z0+.09,.16,.16,.155,'#b99a53');
  box(u,0,z0+.08,.22,.22,.058,'#d0aa56');
  box(u,0,z0+.40,.49,.41,.072,shade(roofColor,-.1));
  box(u,0,z0+.46,.36,.29,.085,roofColor);
  box(u,0,z0+.54,.21,.15,.085,shade(roofColor,.12));
 }
 if(roof==='hayloft'){
  box(-.18*w,.99*d,z-.51,w*1.45,.10,.75,'#644a35');
  box(0,1.17*d,z-.14,w*2.11,d*.57,.089,shade(roofColor,-.19));
  box(0,1.31*d,z-.21,w*2.11,d*.17,.070,shade(roofColor,-.30));
  for(const a of [-1,1])box(a*w*.85,d*1.31,.035,.079,.078,z-.19,'#815d42');
 }
 if(roof==='mill'){
  const u=-w*.43,v=d+.085,R=Math.min(.48,w*.44),center=.51;
  for(let i=0;i<12;i++){
   const a=(i+.5)*tau/12,prev=(i-.5)*tau/12;
   const x=u+Math.cos(a)*R,y=u+Math.cos(prev)*R,Z=center+Math.sin(a)*R,W=center+Math.sin(prev)*R;
   mesh.quad(at([x,v,Z]),at([y,v,W]),at([y,v+.19,W]),at([x,v+.19,Z]),shade('#765535',i%2?.11:-.07));
   if(detail)mesh.tri(at([u-.026,v+.18,center]),at([u+.021,v+.18,center]),at([x,v+.18,Z]),'#986f44');
   if(i%2===0)box(x,v+.09,Z-.021,.11,.29,.043,'#876344');
  }
  box(u,v+.15,center-.059,.12,.37,.12,'#574737');
 }
}
function exteriorWalls(mesh,at,box,poly,z,style,variant,windows=[]){
 const stone=['ashlar','rubble','brick'].includes(style.material);
 for(let i=0;i<poly.length;i++){
  const A=poly[i],B=poly[(i+1)%poly.length],dx=B[0]-A[0],dy=B[1]-A[1],len=Math.hypot(dx,dy);
  if(len<.37||windows.some(q=>Math.abs(dy)<.001&&Math.abs(A[1]-q.v)<.002))continue;
  const nx=dy/len,ny=-dx/len;
  const pos=(f,h,inset=.064)=>at([A[0]+dx*f+nx*inset,A[1]+dy*f+ny*inset,z+h]);
  const band=(t0,t1,h0,h1,c)=>mesh.quad(pos(t0,h0),pos(t1,h0),pos(t1,h1),pos(t0,h1),c);
  const door=(i===0&&z===0);
  const margins=door?[[.02,Math.max(.02,.5-.49/len)],[Math.min(.98,.5+.49/len),.98]]:[[.02,.98]];
  if(stone){
   const n=style.material==='brick'?9:style.material==='rubble'?6:5;
   for(let j=1;j<=n;j++)for(const [a,b] of margins){
    if(b-a<.056)continue;
    const ht=j*1.63/(n+1)+.10,cut=a+(b-a)*(j%2?.32:.67);
    band(a,b,ht,ht+.017,shade(style.wall,-.22));
    band(cut,cut+.010,ht-.13,ht,shade(style.wall,-.15));
   }
  }else{
   for(const [a,b] of margins){
    if(b-a<.04)continue;
    band(a,b,.23,.27,'#63503a');
    band(a,b,1.38,1.435,'#614533');
    if(style.material==='frame'&&b-a>.17){
     const run=(b-a)*.12,r=((i+variant)&1)!==0,from=r?a:b-run,to=r?b-run:a;
     mesh.quad(pos(from,.26),pos(from+run,.26),pos(to+run,.86),pos(to,.86),'#6b4d39');
     band((a+b)*.5-.01,(a+b)*.5+.01,1.12,1.39,'#624432');
    }else if(style.material==='board')for(let j=1;j<5;j++){
     const c=a+(b-a)*j/5;band(c,c+.013,.29,1.36,shade(style.wall,-.17));
    }else if(style.material==='cob')band(a,b,.33,.349,shade(style.wall,-.21));
   }
  }
 }
}
function buildingLandmark(mesh,at,box,b,w,d,style){
 const wood='#775537',stone='#8b7e6e',dark='#41352c',y=d+.085,front=d*.68,u=-w*.63;
 const post=(x,y,z=0,t=.64)=>box(x,y,z,.065,.065,t,wood);
 const rack=(u,v)=>{for(const j of [-1,1])post(u+j*.19,v);box(u,v,.52,.46,.065,.058,wood);};
 const barrel=(u,v,z,r,color)=>{for(let i=0;i<8;i++){
  const a=i*tau/8,b=(i+1)*tau/8;
  const V=(a,h,k=1)=>at([u+Math.cos(a)*r*k,v+Math.sin(a)*r*k,z+h]);
  mesh.quad(V(a,0,.83),V(b,0,.83),V(b,r,.99),V(a,r,.99),shade(color,(i%3-1)*.08));
  mesh.quad(V(a,r),V(b,r),V(b,1.09*r,.77),V(a,1.09*r,.77),shade(color,-.18));
 }};
 const sign=(x,y,h,col)=>{post(x,y,0,h);box(x,y,h*.76,.050,.33,.225,col);};
 switch(style.landmark){
  case 'bins': for(const v of [-.18,.17])barrel(w*.67,y+v,.08,.15,'#a48b59');break;
  case 'timber': for(let i=0;i<4;i++)box(u,y+.033*(i%2),.11+Math.floor(i/2)*.079,.46,.065,.074,i%2?'#bc9566':'#8b6341');break;
  case 'adit':for(const t of [-1,1])post(w*.88,t*d*.63,.10,1.02);box(w*.88,0,1.07,.11,d*1.47,.12,'#48362c');break;
  case 'loading':post(w*.73,-y,0,1.97);box(w*.70,-y,1.88,.35,.064,.076,wood);box(w*.80,-y,.88,.018,.018,1.03,'#a2885a');break;
  case 'hoist':post(u,y,0,1.03);post(u+.33,y,0,1.03);box(u+.165,y,1.04,.49,.07,.09,wood);box(u+.11,y,.49,.023,.023,.55,'#bd9f67');break;
  case 'arcade': for(const k of [-1,1]){post(w*.90,k*front,.04,1.02);box(w*.90,k*front,.94,.15,.15,.12,wood);}box(w*.91,0,1.05,.13,d*1.8,.10,'#715345');break;
  case 'treasury':for(const t of [-1,1])box(w+.02,t*front,.28,.07,.19,.54,dark);break;
  case 'inn':sign(w*.89,-y,1.32,'#a26943');barrel(w*.59,y,.06,.148,'#947043');break;
  case 'school':box(u,y,.61,.31,.045,.27,'#71807b');break;
  case 'anvil':box(w*.63,y,.04,.24,.19,.24,wood);box(w*.63,y,.27,.29,.17,.087,'#45484b');break;
  case 'post':box(w*.66,-y,.50,.30,.04,.17,'#795842');box(w*.66,-y-.026,.56,.18,.019,.025,'#d4b67f');break;
  case 'rack':rack(u,y);for(let i=0;i<3;i++)box(u+(i-1)*.11,y,.04,.023,.023,.57+i*.055,'#9d8155');break;
  case 'arms':for(const t of [-1,1])box(w,t*front,1.41,.047,.20,.25,t<0?'#875045':'#a06850');break;
  case 'target':rack(u,y);box(u,y,.28,.30,.071,.31,'#b09151');box(u,y+.038,.40,.105,.016,.105,'#8a4335');break;
  case 'college': for(const t of [-1,1]){box(w,t*front,.91,.075,.18,.47,'#54646e');box(w+.049,t*front,1.12,.024,.026,.23,stone);}break;
  case 'watch':for(const t of [-1,1])box(w,t*front,1.12,.036,.075,.40,dark);break;
  case 'smelt':box(u,0,1.60,.39,.42,1.18,shade(stone,-.18));box(u,0,2.73,.48,.51,.075,stone);break;
  case 'bench':for(const t of [-1,1])post(w*.64,t*.14,.02,.32);box(w*.64,0,.31,.25,.49,.061,wood);break;
  case 'vats': for(const t of [-1,1])barrel(w*.64,t*y,.06,.21,'#786851');break;
  case 'loom':rack(u,y);for(let i=0;i<6;i++)box(u+(i-2.5)*.058,y,.17,.018,.025,.36,'#bba287');break;
  case 'drying':rack(u,y);for(let i=0;i<3;i++)box(u+i*.12-.12,y,.27,.096,.027,.26,['#99677f','#6d7680','#a07e53'][i]);break;
  case 'pots':for(let i=0;i<3;i++)barrel(w*.65,y-.13+i*.16,.11,.07+i*.012,'#aa7153');break;
  case 'glass': for(let i=0;i<3;i++)barrel(w*.67,y-.12+i*.16,.08,.063,['#68877f','#73938b','#8f9d77'][i]);break;
  case 'oven':box(w*.49,y,.06,.38,.34,.33,'#9b6b53');box(w*.57,y,.21,.26,.24,.15,'#624236');break;
  case 'hay':for(const t of [-1,1])box(u,t*y,.06,.40,.31,.25,'#ac9053');break;
  case 'residence': if(style.variant%3===1)for(const t of [-1,1])box(w,t*front,1.12,.064,.19,.31,wood);break;
 }
}
export function addBuildingModel(mesh,b,h,story=null,plan=null,snow=0,detail=true,view=null,doorLayer=null){
 if(!b||b.fortWall)return;
 const a=Number.isFinite(b.angle)?b.angle:(b.facing??0)*Math.PI/2,rad=b.radius??.85,{w,h:d}=architectureBounds(b);
 const type=b.type,style=architectureStyle(b,plan),stories=plan?.stories??(type==='tower'?2:1),v=plan?.variant??idNumber(type)%4;
 const exterior=story==null,level=exterior?0:minmax(story,0,stories-1),poly=architectureOutline(b);
 const windows=view?.windows?architectureWindows(b):[];
 const tent=architectureTent(b),room=architectureBounds(b),half=Math.min(.47,Math.max(.12,poly[1][1]-.025));
 const entranceRoom={w,d,gap:Math.max(.10,Math.min(room.gap,d-.035)),half,detail};
 const fitted=Object.hasOwn(WAYFARER_BUILDINGS,type)&&Number.isFinite(w+d)&&w>0&&d>0;
 const authored=!fitted&&exterior&&view?.mode!=='facade'&&(detail&&mesh.wayfarerShell!==false||b.type==='flag'||b.type==='well')&&addWayfarerExterior(mesh,b,h,a,
  entranceRoom,stories,tent?architectureTentHeight(b,style.variant):0,snow);
 const box=localBoxes(mesh,b.x,b.y,h+level*2,a),at=localFaces(mesh,b,h+level*2,a);
 if(b.hp===0){
  for(let i=0;i<6;i++)box((phase(v,i)-.5)*w*1.7,(phase(v,i+6)-.5)*d*1.5,0,.17+i*.024,.17,.15+i*.032,'#766d63',i*.15);
  return;
 }
 if(type==='flag'){
  if(fitted){addFittedMarker(mesh,b,h);return;}
  if(authored)return;
  box(0,0,0,.12,.12,1.47,'#7f5b3f');
  box(0,0,1.45,.18,.18,.10,'#c9a260');
  const c=b.factionColor??'#d08257';
  mesh.quad([b.x,b.y+.032,h+1.39],[b.x+.55,b.y+.04,h+1.34],[b.x+.51,b.y+.055,h+1.02],[b.x,b.y+.032,h+1.00],c);
  mesh.quad([b.x,b.y+.032,h+1.00],[b.x+.51,b.y+.055,h+1.02],[b.x+.55,b.y+.04,h+1.34],[b.x,b.y+.032,h+1.39],shade(c,-.09));
  return;
 }
 if(type==='well'){
  if(fitted){addFittedWell(mesh,b,h);return;}
  if(authored)return;
  const unit=b.roomDesign===1?1.5:1,outer=.57*unit,inner=.40*unit,tall=.37*unit;
  const fit=(x,y,z,w,d,t,...rest)=>box(x*unit,y*unit,z*unit,w*unit,d*unit,t*unit,...rest);
  for(let i=0;i<12;i++){
   const angle=i*Math.PI/6,next=(i+1)*Math.PI/6;
   const make=(r,z,theta)=>at([Math.cos(theta)*r,Math.sin(theta)*r,z]);
   const col=['#918c80','#a39b88','#8d8576'][i%3];
   mesh.quad(make(outer,0,angle),make(outer,0,next),make(outer,tall,next),make(outer,tall,angle),col);
   mesh.quad(make(outer,tall,angle),make(outer,tall,next),make(inner,tall,next),make(inner,tall,angle),'#beb59e');
   mesh.quad(make(inner,tall,angle),make(inner,tall,next),make(inner,.08*unit,next),make(inner,.08*unit,angle),'#536064');
  }
  prism(mesh,b.x,b.y,h+.08*unit,.39*unit,.39*unit,.39*unit,.39*unit,.013,'#548889',12,a,'#668e90');
  fit(-.46,0,.18,.10,.11,1.07,'#785537');fit(.46,0,.18,.10,.11,1.07,'#785537');
  fit(0,0,1.12,1.10,.075,.09,'#976b46');fit(0,0,.39,.024,.025,.76,'#ba9f68');
  fit(0,0,.32,.16,.17,.14,'#795334');
  if(detail){
   for(let i=0;i<12;i++){
    const a=(i+.5)*Math.PI/6;
    const p=(r,z,t)=>at([Math.cos(t)*r,Math.sin(t)*r,z]);
    mesh.quad(p(outer+.003,.18*unit,a-.18),p(outer+.003,.18*unit,a+.18),p(outer+.003,.193*unit,a+.18),p(outer+.003,.193*unit,a-.18),'#655e55');
   }
   fit(.58,0,1.12,.19,.065,.08,'#55483d');fit(.65,0,1.12,.058,.064,.20,'#605045');
  }
  return;
 }
 if(tent){
  const c=Math.cos(a),z=Math.sin(a),vtx=(u,v,t)=>[b.x+u*c-v*z,b.y+u*z+v*c,h+t];
  const vari=style.variant,doorless=architectureDoorless(b);
  const camp=campTentProfile(b),tall=architectureTentHeight(b,vari),
   cloth=mixColor(style.tiles,'#e8e6dc',snow*.42);
  const backTop=style.landmark==='wedge'?tall*.43:tall;
  const bow=style.landmark==='bow',aw=style.landmark==='awning';
  const half=Math.min(architectureBounds(b).gap,d-.035),frontHeight=fitted?Math.min(1.14,tall*.70):authored?Math.min(1.14,tall*.74):tall*(1-.75*half/d);
  const fittedCanvas=fitted&&exterior;
  // A single A-frame canvas, stitched ridge, two support poles and guy lines.
  if(fittedCanvas)addFittedTent(mesh,b,h,tall);
  else if(fitted)addFittedFloor(mesh,b,h,0,plan,'#9a7650');
  else box(0,0,.012,w*1.85,d*1.90,.024,'#9a7650');
  if(!authored&&!fittedCanvas)for(const end of [-1,1]){
   if(end===1&&doorless){
    if(style.landmark!=='bell'){
     for(const j of [-1,1])box(w,j*half,0,.051,.058,frontHeight,'#76523b');
     box(w,0,frontHeight,.055,half*2+.061,.049,'#907250');
    }
   }else box(end*w,0,0,.057,.059,tall,'#76523b');
   for(const side of [-1,1]){
    const sx=end*w*.83,vy=side*d*1.29,foot=vtx(sx,vy,.005),tie=vtx(sx,side*d*.29,tall*.67),edge=vtx(sx+.016,vy,.005);
    mesh.tri(tie,foot,edge,'#8b7158');box(sx,vy,0,.054,.054,.13,'#70523f');
   }
  }
  if(authored||fittedCanvas){/* The canvas is drawn around the existing entrance. */}
  else if(exterior&&style.landmark==='bell'){
   // Bell tent with eight tension panels meeting at the central crown.
   const corners=camp?poly:architectureOutline({type:'tower',radius:rad});
   const tip=vtx(0,0,tall+.18);
   for(let i=0;i<corners.length;i++){
    const [x,y]=corners[i],[u,k]=corners[(i+1)%corners.length],color=shade(cloth,vari===9?(i%2?.27:-.17):(i%3-1)*.096);
    if(i===0&&doorless){
     const sill=.055,gap=Math.min(half,Math.abs(y)-.018),header=tall*.58,midX=(x+u)*.5;
     const lip=(t,sign)=>vtx(midX*(1-t),sign*gap*(1-t),sill+t*(tall+.18-sill));
     const ratio=(header-sill)/(tall+.18-sill);
     mesh.tri(vtx(x,y,sill),lip(0,-1),lip(ratio,-1),color);
     mesh.tri(vtx(u,k,sill),lip(ratio,1),lip(0,1),shade(color,.08));
     mesh.tri(vtx(x,y,sill),lip(ratio,-1),tip,color);
     mesh.tri(vtx(u,k,sill),tip,lip(ratio,1),shade(color,.08));
     mesh.tri(lip(ratio,-1),lip(ratio,1),tip,color);
    }else if(i===0&&(b.door?.open||b.door?.hp===0)){
     mesh.tri(vtx(x,y,.055),vtx(x,y*.22,.34),tip,color);
     mesh.tri(vtx(u,k*.22,.34),vtx(u,k,.055),tip,shade(color,.09));
    }else mesh.tri(vtx(x,y,.055),vtx(u,k,.055),tip,color);
   }
   box(0,0,0,.060,.061,tall+.18,'#76523b');
  }else if(exterior){
   for(const side of [-1,1]){
    const t=side*d;
    if(bow){
     const q=t*.63,H=tall*.56;
     mesh.quad(vtx(-w,t,.08),vtx(w,t,.08),vtx(w,q,H),vtx(-w,q,H),shade(cloth,side*.06-.11));
     mesh.quad(vtx(-w,q,H),vtx(w,q,H),vtx(w,0,tall),vtx(-w,0,backTop),shade(cloth,side*.07+.07));
    }else mesh.quad(vtx(-w,t,.08),vtx(w,t,.08),vtx(w,0,tall),vtx(-w,0,backTop),shade(cloth,side*.068));
    if(detail)for(let j=1;j<=3;j++){
     const u=-w+j*w*.5;
     mesh.quad(vtx(u-.012,t,.082),vtx(u+.012,t,.082),vtx(u+.012,0,tall+.004),vtx(u-.012,0,tall+.004),shade(cloth,.15));
    }
    if(aw)mesh.quad(vtx(-w*.68,t*.53,tall*.48),vtx(w*.79,t*.53,tall*.48),vtx(w*.79,t*1.13,tall*.40),vtx(-w*.68,t*1.13,tall*.40),shade(cloth,.18));
    mesh.quad(vtx(-w,t,.09),vtx(w,t,.09),vtx(w,t*.965,.13),vtx(-w,t*.965,.13),'#9e794f');
    const opening=b.door?.open||b.door?.hp===0,flap=opening?side*.28:0,color=shade(cloth,side*.065-.12);
    if(doorless){
     const edge=side*half,head=frontHeight;
     const left=vtx(w,edge,.08),top=vtx(w,edge,head),tip=vtx(w,0,tall),corner=vtx(w,side*d,.08);
     mesh.tri(corner,left,top,color);mesh.tri(corner,top,tip,color);
     if(side===1)mesh.tri(vtx(w,-edge,head),top,tip,color);
    }else mesh.tri(vtx(w,side*d,.08),vtx(w,flap,.08),vtx(w,0,tall),color);
   }
   mesh.tri(vtx(-w,-d,.08),vtx(-w,d,.08),vtx(-w,0,backTop),shade(cloth,-.15));
   box(0,0,tall-.014,w*2+.1,.049,.036,'#ad8c62');
  }else{
   const walls=mesh.values.length;
   if(view?.mode==='section'){
    const outline=view.wallMesh?localBoxes(view.wallMesh,b.x,b.y,h,a):box;
    shell(outline,poly,0,.045,.60,shade(cloth,-.10),'#76523b',v);
   }
   else for(const side of [-1,1])box(0,side*d,.03,w*2,.042,.23,shade(cloth,side*.05));
   if(mesh.values.length>walls)mesh.roomWall={start:walls,end:mesh.values.length};
   interiorStuff(box,b,0,plan,mesh,h);
  }
  if(exterior&&view?.furniture)interiorStuff(box,b,0,plan,mesh,h);
  if(camp?.kind==='business'&&exterior){
   // Dyed entrances tell different work tents apart at playing distance.
   for(const side of [-1,1]){
    const trim=shade(cloth,side===1?.32:.20);
    box(w+.035,side*(half+.10),.08,.075,.11,frontHeight*.79,trim);
    if(detail)box(w+.085,side*(half+.10),.35,.037,.22,.06,'#c5ad78');
   }
  }
  // Old realms may still contain a real canvas flap. The current doorless
  // tent designs have none; an old one renders its leaf in the opaque pass.
  if(!doorless&&b.door&&b.door.hp!==0){
   const leaf=doorLayer??view?.doorMesh??mesh,start=leaf.values?.length;
   const front=!fitted&&style.landmark==='bell'?(camp?poly:architectureOutline({type:'tower',radius:rad}))[0][0]:w;
   const ink=shade(cloth,b.door.locked?-.30:-.13);
   if(b.door.open){for(const side of [-1,1])
    leaf.tri(vtx(front+.018,side*half,.09),vtx(front+.10,side*half*.72,.18),vtx(front+.018,side*half*.36,frontHeight),ink);}
   else leaf.quad(vtx(front+.018,-half,.09),vtx(front+.018,half,.09),
    vtx(front+.018,half*.45,frontHeight),vtx(front+.018,-half*.45,frontHeight),ink);
   leaf.contactPart?.('door',b.id,start);
  }
  addMountedSconce(box,b,true,!exterior,detail?mesh:null,h);
  addSignHardware(box,b);
  return;
 }
 const material=shade(style.wall,(v-1.5)*.036),timber=style.roof==='crenel'?'#6e635c':'#664935';
 const board=view?(level===0?'#7f6547':'#826649'):(level===0?'#927451':'#957556');
 if(authored){
  if(view?.furniture)interiorStuff(box,b,0,plan,mesh,h);
 }else if(exterior&&fitted){
  addFittedBuildingBody(mesh,b,h,stories,plan);
  roofModel(mesh,at,box,poly,w,d,stories*2,style,snow,detail);
  if(detail)buildingLandmark(mesh,at,box,b,w,d,style);
  if(view?.furniture)interiorStuff(box,b,0,plan,mesh,h);
 }else if(exterior){
  const towerCap=detail&&addWayfarerTowerCap(mesh,b,h,a,w,d,snow);
  const wallStories=towerCap?1:stories;
  deck(mesh,at,architectureOutline(b,.045),0,.128,shade(material,-.19));
  for(let story=0;story<wallStories;story++){
   const z=story*2,p=story>0&&style.roof==='jetty'?architectureOutline(b,.11):poly;
   shell(box,p,story,z+.08,1.81,material,timber,v+story,false,story===0?windows:[]);
   if(style.roof==='pavilion')for(const [x,y] of p)box(x,y,z+.77,.155,.155,1.12,timber);
   deck(mesh,at,p.map(([x,y])=>[x*1.035,y*1.04]),z+1.89,.11,timber);
  }
  if(['buttress','crenel'].includes(style.roof))for(const [x,y] of poly)if(x<0||Math.abs(y)>.49*d)box(x,y,.12,.19,.19,1.58,shade(material,-.15));
  if(detail){
   for(let j=0;j<wallStories;j++)exteriorWalls(mesh,at,box,j&&style.roof==='jetty'?architectureOutline(b,.11):poly,j*2,style,style.variant+j,j===0?windows:[]);
   if(!towerCap&&!addWayfarerWorksiteLandmark(mesh,b,h,a,w,d))buildingLandmark(mesh,at,box,b,w,d,style);
  }
  if(!towerCap)roofModel(mesh,at,box,poly,w,d,stories*2,style,snow,detail);
  if(view?.furniture)interiorStuff(box,b,0,plan,mesh,h);
 }else{
  if(fitted)addFittedFloor(mesh,b,h+(b.type==='jail'&&level===0?.022:0),level,plan,board);
  else{
   deck(mesh,at,architectureOutline(b,.014),-.06,.095,board);
   box(0,0,0,w*1.16,d*.88,.038,board);
  }
  for(let j=0;j<poly.length;j++){
   const [x,y]=poly[j],[u,v]=poly[(j+1)%poly.length];
   edgeBox(box,x*.96,y*.96,u*.96,v*.96,.032,.014,shade(board,.19),.035);
  }
  {
   const section=view?.mode==='section',walls=mesh.values.length;
   const wallBox=section&&view.wallMesh?localBoxes(view.wallMesh,b.x,b.y,h+level*2,a):box;
   if(fitted)addFittedInteriorWalls(section&&view.wallMesh?view.wallMesh:mesh,b,h,level,plan,view?.cutaway||view?.mode!=='inside'&&!section,section?windows:[]);
   else shell(wallBox,poly,level,.036,section||view?.mode==='inside'?1.81:1.01,material,timber,v,view?.mode!=='inside'&&!section,section?windows:[]);
   // Interior partitions, private bedroom doors and stairs can obscure the hero
   // just like the exterior shell. Include their actual triangles in the same
   // camera-only window; furnishings keep their own individual contact ranges.
   interiorStructure(box,b,level,plan,view);
   if(mesh.values.length>walls)mesh.roomWall={start:walls,end:mesh.values.length};
  }
  interiorStuff(box,b,level,plan,mesh,h,view,false);
  if(b.type==='jail'&&level===0)addFittedJailCells(mesh,b,h);
 }
 if(authored)addWayfarerServiceEntrance(box,b,entranceRoom);
 if(level===0&&b.door?.hp!==0){
  const doorMesh=doorLayer??view?.doorMesh??mesh,doorBox=doorMesh===mesh?box:localBoxes(doorMesh,b.x,b.y,h,a);
  const start=doorMesh.values?.length;
  if(b.door?.crevice&&!b.door.open&&!b.door.hingeBroken){
   const side=Math.min(.47,Math.max(.12,poly[1][1]-.025)),gap=1/60,ink='#92694a';
   // The slot is genuinely open between these two leaves through its full thickness.
   doorBox(w+.025,0,.035,.19,side*2,.555,ink);
   doorBox(w+.025,0,1.04,.19,side*2,.25,ink);
   for(const sign of [-1,1])doorBox(w+.025,sign*(side+gap/2)*.5,.59,.19,side-gap/2,.45,ink);
  }else if(b.door?.concealed&&!b.door.open&&!b.door.hingeBroken){
   const side=Math.min(.47,Math.max(.12,poly[1][1]-.025));
   // Real physical door fits within its existing opening, wall-facing
   // finish and no exposed handle, seams or lock hardware.
   doorBox(w+.025,0,.035,.19,side*2+.018,1.25,material);
  }else if(!(fitted?addFittedDoor(doorMesh,b,h):addWayfarerDoor(doorMesh,b,h,a,entranceRoom,stories,authored||mesh.wayfarer&&!exterior&&detail))){
   const side=Math.min(.47,Math.max(.12,poly[1][1]-.025)),len=side*2,theta=b.door?.open?Math.PI/2:0;
   doorBox(w+(authored?.041:.058)+Math.sin(theta)*len*.5,side-Math.cos(theta)*len*.5,.042,.065,len,authored?1.08:view?1.20:.81,b.door?.locked?'#90594b':'#986947',theta);
   doorBox(w+(authored?.073:.09)+Math.sin(theta)*len*.73,side-Math.cos(theta)*len*.73,.44,.048,.057,.053,'#c7a66b',theta);
  }
  doorMesh.contactPart?.('door',b.id,start);
 }
 if(level===0){addMountedSconce(box,b,true,!exterior,detail?mesh:null,h);addSignHardware(box,b);}
}
// Outdoor furnishing kits. These meshes are independent of a building's
// roof/cutaway and use the same ground anchor as the Classic 2D silhouettes.
export function addYardProp(mesh,o,h){
 if(o.kind==='handcart'&&o.tipped&&mesh.values){
  const start=mesh.values.length;addYardProp(mesh,{...o,tipped:false},h);
  const a=o.angle??0,co=Math.cos(a),si=Math.sin(a),angle=(o.tipSide===-1?-1:1)*1.12,c=Math.cos(angle),s=Math.sin(angle);
  let low=Infinity;for(let i=start;i<mesh.values.length;i+=6){const x=mesh.values[i]-o.x,y=mesh.values[i+1]-o.y,z=mesh.values[i+2]-h,u=x*co+y*si,v=-x*si+y*co,nv=v*c-z*s,nz=v*s+z*c;mesh.values[i]=o.x+u*co-nv*si;mesh.values[i+1]=o.y+u*si+nv*co;mesh.values[i+2]=h+nz;low=Math.min(low,nz);}
  if(low<0)for(let i=start;i<mesh.values.length;i+=6)mesh.values[i+2]-=low;return;
 }
 const {x,y,kind}=o,a=o.angle??0,c=Math.cos(a),s=Math.sin(a),v=o.variant??.5;
 const xy=(u,w)=>[x+u*c-w*s,y+u*s+w*c];
 const point=(u,w,z)=>[...xy(u,w),h+z];
 const box=localBoxes(mesh,x,y,h,a),wood=['#674b34','#80603e','#98754b'][Math.min(2,Math.floor(v*3))],iron='#55514c';
 const vessel=(u,w,z,r,col,pot=true)=>{
  const [i,j]=xy(u,w),rim=shade(col,.17);
  prism(mesh,i,j,h+z,r*.64,r*.64,r,r,r*(pot?.71:.23),col,8,a,shade(col,-.41));
  prism(mesh,i,j,h+z+r*(pot?.71:.23),r,r,r,r,r*.08,rim,8,a,shade(col,-.39));
 };
 const rack=(u=0,w=0)=>{
  for(const i of [-1,1])for(const j of [-1,1])box(u+i*.36,w+j*.14,0,.07,.068,.76,wood);
  for(const z of [.18,.44,.68])box(u,w,z,.85,.38,.048,shade(wood,.16));
 };
 const assembly=o.kind==='warSite'?o.artKind:kind;
 const envelope=assembly==='warRam'?[1.94,1.05,1.09]:assembly==='warCatapult'?[1.79,1.12,1.59]:
  assembly==='warTrebuchet'?[2.09,1.29,1.85]:assembly==='musterBell'?[.99,.49,1.25]:null;
 if(envelope&&addWayfarerAssembly(mesh,WAYFARER_YARD[assembly],x,y,h,a,envelope,wayfarerAssemblyStage(o.progress,o.labor)))return;
 if(kind==='warSite'||Number.isFinite(o.progress)&&o.progress<o.labor){
  const r=o.radius??.72,f=o.progress<=0?0.12:o.progress/Math.max(o.labor,1);
  for(const u of [-r*.63,r*.63])for(const w of [-r*.53,r*.53])box(u,w,0,.065,.07,.28,'#ba895e');
  for(const w of [-.16,0,.16])box(0,w,.022,.56*f,.08,.065,'#907152');
  return;
 }
 const way=WAYFARER_YARD[kind],profile=Object.hasOwn(YARD_FURNITURE,kind)?YARD_FURNITURE[kind]:null;
 const dimensions=kind==='handcart'?[1.51,.75,.571]:kind==='warFire'?[.81,.81,.47]:kind==='warRam'?[1.94,1.05,1.09]:
  kind==='warCatapult'?[1.79,1.12,1.59]:kind==='warTrebuchet'?[2.09,1.29,1.85]:kind==='musterBell'?[.99,.49,1.25]:
  [o.w??profile?.w??1.09,o.d??profile?.d??.79,o.t??profile?.t??.82];
 if(addWayfarerWorldMesh(mesh,way,x,y,h,a,...dimensions,{
  ...(kind==='handcart'?{anchorX:0,anchorY:0}:null),
  ink:kind==='warFire'&&o.magicExtinguished?(name=>!['Ember','Fire','Soot'].includes(name)):null
 })){
  if(kind==='handcart'&&o.cargoAppearance)addCartCargo(mesh,o,h,addEquipmentModel);
  return;
 }
 if(kind==='musterBell'){
  for(const u of [-.38,.38])box(u,0,0,.09,.11,1.18,wood);
  box(0,0,1.10,.90,.15,.15,'#6f503c');
  box(0,0,.73,.038,.038,.43,iron);
  prism(mesh,x,y,h+.62,.19,.16,.11,.085,.24,'#a47733',9,a,'#774f25');
  prism(mesh,x,y,h+.605,.205,.18,.205,.18,.045,'#c39446',9,a,'#73532c');
  return;
 }
 if(kind==='warFire'){
  for(let i=0;i<6;i++){
   const th=i*Math.PI/3;box(.33*Math.cos(th),.33*Math.sin(th),0,.15,.15,.105,'#79776e',th);
  }
  for(const w of [-.07,.07])box(0,w,.041,.58,.075,.07,'#78543c',w*14);
  if(!o.magicExtinguished){prism(mesh,x,y,h+.1,.21,.20,.047,.053,.31,'#db763b',7,0,'#f5b34b');
   prism(mesh,x+.04,y-.03,h+.12,.13,.10,.011,.017,.34,'#f6a849',7,.31,'#f7cf73');}return;
 }
 if(['warRam','warCatapult','warTrebuchet'].includes(kind)){
  const ram=kind==='warRam',large=kind==='warTrebuchet',depth=large?.61:ram?.44:.51,l=large?1.95:1.72;
  for(const w of [-depth,depth]){
   box(0,w,.16,l,.11,.15,wood);box(0,w,.36,l*.83,.075,.085,shade(wood,.15));
   for(const u of [-l*.40,l*.40]){box(u,w,.07,.28,.087,.30,iron);box(u*.88,w*.88,.23,.12,.12,ram?.72:large?1.30:.84,wood);}
  }
  for(const u of [-l*.28,l*.28])box(u,0,.12,.11,depth*2,.10,wood);
  if(ram){
   for(const w of [-.30,.30])box(0,w,.93,l*.96,.46,.09,'#927755',w*.19);
   box(.16,0,.46,l*1.03,.20,.19,'#795739');box(l*.57,0,.47,.17,.225,.21,iron);
   for(const u of [-.36,.32])box(u,0,.62,.035,.035,.25,'#b59b6b');
  }else{
   const top=large?1.53:1.17;
   box(.06,0,top-.22,.14,depth*2.23,.14,iron);
   const p0=point(-.64,-.08,top+.30),p1=point(.74,-.08,top-.52),p2=point(.74,.08,top-.57),p3=point(-.64,.08,top+.27);
   mesh.quad(p0,p1,p2,p3,shade(wood,.25));
   mesh.quad(p0,p1,point(.74,-.08,top-.64),point(-.64,-.08,top+.16),shade(wood,.07));
   if(large)box(.66,0,top-.69,.43,.37,.30,'#6e6d63');
   else{box(-.66,0,top+.27,.31,.36,.10,iron);vessel(-.65,0,top+.31,.105,'#7b7869',false);}
  }
  return;
 }
 if(kind==='handcart'){
  // A low planked body astride a single axle, a pair of large spoked
  // wheels and hand-pulled twin shafts (not a four-wheel horse wagon).
  for(const w of [-.20,-.07,.07,.20])box(-.09,w,.30,.84,.126,.047,shade(wood,w<0?.15:.07));
  for(const w of [-.267,.267]){
   box(-.09,w,.33,.88,.041,.105,shade(wood,.02));
   box(-.09,w,.44,.88,.043,.098,shade(wood,.16));
   box(.43,w*.83,.285,.98,.061,.065,shade(wood,.04));
   box(.83,w*.83,.287,.16,.072,.066,shade(wood,.21));
   box(-.42,w*.78,.012,.062,.064,.30,wood);
  }
  box(0,0,.266,.102,.82,.058,iron);
  for(const u of [-.53,.34])box(u,0,.345,.040,.56,.178,shade(wood,.12));
  for(const w of [-.338,.338]){
   const rim=(i,r,offset=0)=>{const t=i*Math.PI/6;return point(Math.cos(t)*r,w+offset,.298+Math.sin(t)*r);};
   for(let i=0;i<12;i++){
    mesh.quad(rim(i,.295),rim(i+1,.295),rim(i+1,.251),rim(i,.251),i%3?wood:shade(wood,.20));
    mesh.quad(rim(i,.300,.026),rim(i+1,.300,.026),rim(i+1,.300,-.023),rim(i,.300,-.023),iron);
    if(i%2===0){
     const t=i*Math.PI/6,si=Math.sin(t)*.018,co=Math.cos(t)*.018;
     mesh.quad(point(-si,w,.298+co),point(.257*Math.cos(t)-si,w,.298+.257*Math.sin(t)+co),
      point(.257*Math.cos(t)+si,w,.298+.257*Math.sin(t)-co),point(si,w,.298-co),shade(wood,.25));
    }
   }
   box(0,w,.252,.097,.079,.093,wood);
  }
  if(o.cargoAppearance)addCartCargo(mesh,o,h,addEquipmentModel);
  return;
 }
 if(kind==='timber'||kind==='firewood'){
  const count=kind==='timber'?5:3,L=kind==='timber'?1.04:.61;
  box(0,0,.025,L*1.1,.58,.072,wood);
  for(let i=0;i<count;i++){
   const u=(i%3-1)*.161,w=i>2?.19:.04,z=i>2?.234:.096;
   box((i%2)*.07-.03,u,z,L-i*.036,.141,.127,shade(wood,i%2?.10:-.04),i%2?.08:-.05);
   box((L-i*.036)*.5+(i%2)*.07-.026,u,w+.055,.021,.116,.101,'#b48b5a');
  }
  return;
 }
 if(kind==='baskets'){
  vessel(-.23,-.14,0,.215,'#aa8453');vessel(.24,.08,0,.164,'#a07747');vessel(.05,.27,0,.143,'#bd9a64');
  box(.24,.08,.129,.23,.034,.025,'#987347');return;
 }
 if(kind==='cookware'){
  for(const u of [-.29,.29])for(const w of [-.12,.12])box(u,w,0,.073,.070,.36,wood);
  box(0,0,.343,.79,.41,.058,shade(wood,.15));
  vessel(-.22,0,.401,.155,'#9f7052');vessel(.15,.01,.401,.134,iron,false);box(.30,.015,.429,.22,.045,.023,iron);
  vessel(.23,-.26,0,.155,'#765847');return;
 }
 rack();
 if(kind==='toolrack'){
  for(const u of [-.25,0,.23]){box(u,.03,.489,.028,.04,.259,wood,.1);box(u,.03,.708,.11,.054,.065,iron,.16);}
  box(-.18,0,.228,.32,.27,.147,'#715643');vessel(.24,.07,.487,.105,iron,false);return;
 }
 const glaze=kind==='ceramics'?'#ac6650':'#9b7f54';
 for(const [u,w,z,r,q] of [[-.22,0,.228,.127,glaze],[.20,.02,.228,.113,'#bd9673'],[-.25,.03,.488,.107,'#825d4c'],[.025,.0,.488,.092,'#8b8b72'],[.26,.02,.488,.104,glaze],[-.14,.02,.728,.12,glaze]]){
  vessel(u,w,z,r,q);
 }
}
export function drawYardProp(ctx,o,x,y,z){
 const v=o.variant??.5,wood=['#77593e','#8d6846','#a17c52'][Math.min(2,Math.floor(v*3))],iron='#4a4642';
 ctx.save();ctx.translate(x,y);ctx.rotate(o.angle??0);ctx.scale(z,z);if(o.kind==='handcart'&&o.tipped)ctx.transform(1,0,.19*(o.tipSide??1),.53,0,0);
 const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x-w/2,y-h/2,w,h);};
 const disc=(x,y,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();};
 const pot=(x,y,r,color)=>{disc(x,y,r,'#42372e');disc(x,y,r*.85,color);disc(x,y,r*.61,'#5d4b3a');};
 ctx.fillStyle='#302b2837';ctx.beginPath();ctx.ellipse(.03,.059,.64,.314,0,0,Math.PI*2);ctx.fill();
 if(o.kind==='warSite'||Number.isFinite(o.progress)&&o.progress<o.labor){
  const r=o.radius??.72;for(const u of [-r*.63,r*.63])for(const w of [-r*.53,r*.53])rect(u,w,.08,.09,'#c7925d');
  rect(0,0,.51*Math.max(.19,o.progress/Math.max(o.labor,1)),.46,'#9c7951');
 }else if(o.kind==='musterBell'){
  rect(-.35,0,.12,.34,wood);rect(.35,0,.12,.34,wood);rect(0,0,.87,.105,wood);disc(0,0,.18,'#c09546');disc(0,0,.10,'#9b6e35');
 }else if(o.kind==='warFire'){
  for(let i=0;i<6;i++){const a=i*Math.PI/3;disc(.32*Math.cos(a),.32*Math.sin(a),.086,'#858177');}
  if(o.magicExtinguished){disc(0,0,.21,'#524036');}else{disc(0,0,.21,'#bf6335');disc(-.033,0,.115,'#f7b552');disc(.05,-.03,.078,'#f8d986');}
 }else if(['warRam','warCatapult','warTrebuchet'].includes(o.kind)){
  const ram=o.kind==='warRam',large=o.kind==='warTrebuchet',d=large?.56:ram?.40:.49;
  for(const w of [-d,d]){
   rect(0,w,large?1.93:1.72,.13,wood);
   for(const u of [-.63,.63])rect(u,w,.29,.12,iron);
  }
  for(const u of [-.49,.51])rect(u,0,.13,2*d,wood);
  if(ram){rect(0,0,1.43,.79,'#a08766');rect(.20,0,1.81,.25,'#91724a');rect(1.03,0,.15,.28,iron);}
  else{rect(0,0,1.47,.18,'#c19b66');if(large)rect(.68,0,.36,.40,'#777164');else pot(-.70,0,.17,'#7e7769');}
 }else if(o.kind==='handcart'){
  for(const w of [-.35,.35]){
   rect(0,w,.56,.094,iron);for(const u of [-.22,0,.22])rect(u,w,.023,.098,'#be9a60');
   rect(.46,w*.67,.93,.068,wood);
  }
  for(const w of [-.198,-.065,.065,.198])rect(-.09,w,.86,.122,wood);
  for(const w of [-.267,.267])rect(-.09,w,.88,.056,'#ba9666');
  for(const u of [-.52,.34])rect(u,0,.065,.58,'#b48e5d');
  if(o.cargoAppearance)paintFlatCartCargo(ctx,o.id,o.cargoAppearance,addEquipmentModel);
 }else if(o.kind==='firewood'||o.kind==='timber'){
  const l=o.kind==='timber'?1:.60;
  for(const w of [-.15,0,.15]){
   rect(0,w,l,.128,wood);rect(l/2-.025,w,.078,.11,'#c29a67');rect(0,w-.038,l*.84,.018,'#594333');
  }
 }else if(o.kind==='baskets'){
  pot(-.23,-.11,.19,'#b68a57');pot(.22,.08,.158,'#bd9565');pot(.06,.24,.111,'#c6a474');
 }else{
  rect(0,0,.86,.39,wood);
  for(const w of [-.183,.183])rect(0,w,.86,.035,'#b18a5d');
  if(o.kind==='cookware'){pot(-.25,0,.144,'#ac6e4c');disc(.12,0,.13,iron);rect(.30,0,.19,.043,iron);pot(.25,-.27,.127,'#915e4c');}
  else if(o.kind==='toolrack'){for(const u of [-.26,0,.23]){rect(u,.025,.037,.25,'#ac8255');rect(u,-.09,.13,.067,iron);}}
  else for(const [u,w,q] of [[-.26,-.034,'#c48361'],[-.013,.035,'#bd9a6c'],[.24,-.01,'#ad7356']])pot(u,w,.106,q);
 }
 ctx.restore();
}

export function addWorldProp(mesh,kind,o,h,detail=0){
 if(kind==='wall'||kind==='roadWall'){
  const a=o.a,b=o.b;if(!a||!b)return;
  const yaw=Math.atan2(b.y-a.y,b.x-a.x),length=Math.hypot(b.x-a.x,b.y-a.y);
  if(length<=.01)return;
  const stone=o.kind==='stone',col=stone?'#999083':'#94684a',width=stone?.25:.19,box=localBoxes(mesh,(a.x+b.x)/2,(a.y+b.y)/2,h,yaw);
  if(o.walkable){
   const base=stone?'#8f8b80':'#8f6444',trim=stone?'#a6a195':'#b2885e',width=FORT_WIDTH;
   if(o.towerActive){
    const w=1.78,d=1.64;
    box(0,0,0,w,d,.19,shade(base,-.20));
    box(0,0,.19,w*.94,d*.94,FORT_TOWER_DECK-.19,base);
    box(0,0,FORT_TOWER_DECK-.10,w,d,.11,trim);
    for(const side of [-1,1]){
     box(0,side*.75,FORT_TOWER_DECK,w,.13,.26,base);
     box(side*.82,0,FORT_TOWER_DECK,.13,d,.26,base);
     for(const i of [-1,0,1]){
      box(i*.66,side*.75,FORT_TOWER_DECK+.24,.22,.22,.24,trim);
      if(i===0)box(side*.82,0,FORT_TOWER_DECK+.24,.20,.22,.24,trim);
     }
     for(const z of [.48,.99]){
      box(0,side*.775,z,.105,.02,.31,'#403d34');
      box(side*.84,0,z,.025,.10,.31,'#403d34');
     }
    }
    // Open side gallery connects the lower curtain walk to the firing floor.
    for(const side of [-1,1])for(let i=0;i<4;i++)box(side*(1.12-i*.13),0,FORT_DECK,.21,.52,(i+1)*(FORT_TOWER_DECK-FORT_DECK)/4,trim);
   }else{
    if(!o.gate){
     box(0,0,0,length,width*.87,FORT_DECK-.09,base);
     if(o.fortDetail!==false){
      const rows=stone?4:1,cols=Math.max(2,Math.ceil(length/(stone?.36:.14)));
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
       const u=(i+.5)*length/cols-length/2;
       for(const side of [-1,1])box(u,side*width*.44,stone?.035+j*.245:.02,
        length/cols*(stone?.93:.91),.055,stone?.216:.97,shade(base,((i*3+j)%7-3)*.025));
      }
     }
    }else{
     for(const side of [-1,1])box(side*(length*.5-.108),0,0,.216,width,FORT_DECK,trim);
     if(!o.gate.open)for(const side of o.gate.span==='double'?[-1,1]:[0]){
      box(side*length*.23,0,.035,length*(side?.46:.83),.18,FORT_DECK-.115,'#825938');
      for(const z of [.29,.65])box(side*length*.23,-.105,z,length*(side?.44:.79),.05,.07,'#54504a');
     }else for(const side of [-1,1])box(side*(length*.5-.14),.37,.035,.13,.67,FORT_DECK-.115,'#825938');
    }
    box(0,0,FORT_DECK-.10,length,width,.105,trim);
    const n=Math.max(1,Math.ceil(length/.54));
    for(const side of [-1,1]){
     const positions=o.stair?.side===side?[-1,1]:[0];
     for(const v of positions)box(v*length*.365,side*(width*.5-.06),FORT_DECK,length*(v?.27:1),.12,.13,base);
     for(let i=0;i<n;i++){
      const u=(i+.5)*length/n-length*.5;
      if(o.stair?.side!==side||Math.abs(u)>FORT_STAIR_WIDTH*.55)
       box(u,side*(width*.5-.06),FORT_DECK+.13,Math.min(.24,length/n*.65),.13,stone?.195:.12,trim);
     }
    }
   }
   if(o.stair){
    const side=o.stair.side,start=FORT_WIDTH*.46,end=FORT_STAIR_RUN,len=end-start,
     foot=o.fortFootOffset??0,stairs=o.fortDetail===false?5:9;
    for(let i=0;i<stairs;i++){
     const at=start+(i+.5)*len/stairs,t=1-i/stairs,
      bottom=Math.min(foot,0),high=foot+(FORT_DECK-foot)*t;
     box(0,side*at,bottom,FORT_STAIR_WIDTH,len/stairs+.012,high-bottom,shade(trim,i%2?.02:-.09));
    }
   }
   return;
  }
  if(o.gate){
   if(o.fortDetail!==false&&addWayfarerGate(mesh,o,(a.x+b.x)/2,(a.y+b.y)/2,h,yaw,length,Math.max(.21,width),1.26))return;
   const side=length*.5-.07;
   for(const x of [-side,side])box(x,0,0,.16,.22,1.25,'#684a36');
   box(0,0,1.14,length,.18,.12,'#85593c');
   if(o.gate.open&&o.gateClose){
    const theta=(1-o.gateClose)*Math.PI/2,leaf=side*.92;
    for(const sign of [-1,1]){
     const x=sign*(side-Math.cos(theta)*leaf*.5),y=Math.sin(theta)*leaf*.5,angle=-sign*theta;
     box(x,y,.05,leaf,.135,1.03,'#9e7350',angle);
     for(const z of [.34,.78])box(x,y+.045,z,leaf*.94,.05,.075,'#54493e',angle);
    }
   }else if(o.gate.open){
    for(const x of [-side,side])box(x,.37,.05,.13,.75,.99,'#9e7350');
   }else{
    for(let i=0;i<8;i++)box((i-3.5)*length/9,0,.04,length/9-.01,.14,1.08,i%2?'#9e7350':'#8a603f');
    for(const z of [.34,.78])box(0,-.11,z,length*.85,.05,.075,'#54493e');
   }
   return;
  }
  const panel=o.campPen||o.civicPen||o.layer==='livestock-pen'?'pen_fencing':
   o.warCamp?'field_camp_palisade':stone?'stone_curtain_wall':'wood_curtain_wall';
  if(o.fortDetail!==false&&addWayfarerWorldMesh(mesh,panel,(a.x+b.x)/2,(a.y+b.y)/2,h,yaw,length,width,stone?1.11:.94))return;
  const n=Math.max(1,Math.ceil(length/(stone?.47:.24)));
  for(let i=0;i<n;i++){
   const x=(i+.5)/n*length-length/2,w=length/n-.02;
   box(x,0,0,Math.max(.06,w),width,.48,shade(col,i%2?.08:-.09));
   box(x,0,.48,Math.max(.06,w),width*.92,.46,shade(col,i%2?-.04:.08));
   if(stone&&(i===0||i%3===0))box(x,0,.94,Math.max(.07,w),width,.17,shade(col,.14));
  }
  return;
 }
 const x=o.x,y=o.y;if(!Number.isFinite(x)||!Number.isFinite(y))return;
 if(kind==='corpse'){
  const c=o.corpse;if(!c)return;
  remains(mesh,o,h);return;
 }
 if(kind==='drop'){
  const written=(o.modularDropView??o.modularDrop?.value)?.kind==='spellCard';
  if(written||o.pack?.blankSpellCard>0&&Object.keys(o.pack).length===1){
   const z=h+(Number.isFinite(o.surfaceZ)?o.surfaceZ:0);
   mesh.box(x,y,z,.13,.09,.006,'#dabf89',.12);
   if(written)for(let i=-1;i<=1;i++)mesh.box(x,y+i*.018,z+.008,.078,.009,.003,'#71523b',.12);
   return;
  }
  if(o.classSupplyParcel){addSupplyParcelModel(mesh,o,h);return;}
  const prop=!o.reserved&&!o.carryPack&&!o.modularDrop&&classPropInBag(o.pack);
  if(prop){const angle=idNumber(o.id)%360*Math.PI/180;addEquipmentModel(mesh,prop,{origin:[x,y,h+.04],yaw:angle,axis:prop==='classHubcap'?[0,0,1]:[Math.cos(angle),Math.sin(angle),0],scale:1});return;}
  if(!o.reserved&&!o.modularDrop&&!o.carryPack&&!o.corpse){
   const keys=Object.keys(o.pack??{}).filter(k=>o.pack[k]>0);
   if(loose(mesh,o.iceBlock?'iceBlock':keys.length>1?'mixed':keys[0],frame(x,y,h,idNumber(o.id)%360*Math.PI/180)))return;
  }
  if(addWayfarerDrop(mesh,o,h,(idNumber(o.id)%360)*Math.PI/180))return;
  if(!o.reserved&&!o.carryPack&&(o.pack?.emptyBucket>0||o.pack?.water>0)&&Object.keys(o.pack).length===1){
   const filled=o.pack.water>0;
   prism(mesh,x,y,h,.16,.15,.188,.177,.28,'#936747',10,0,filled?'#68aeb7':'#413023');
   mesh.box(x,y,h+.22,.37,.035,.05,'#665b4b');
   mesh.box(x,y,h+.35,.23,.035,.035,'#766b5b');
   for(const i of [-1,1])mesh.box(x+i*.104,y,h+.26,.035,.035,.10,'#766b5b');
   return;
  }
  if(o.iceBlock){addCarvedIceModel(mesh,x,y,h,.245,.135,.24);return;}
  if(o.carryPack){
   const k=o.carryPack.kind,size=k==='backpack'?.31:k==='bag'?.245:.20,tone=k==='backpack'?'#745039':k==='bag'?'#a07850':'#c0a578';
   jewel(mesh,x,y,h,size,size*.69,size*1.42,tone,8,.4);
   mesh.box(x,y,h+size*.84,size*.94,size*.33,size*.11,'#6f4d32',.4);
   if(k!=='sack')mesh.box(x,y,h+size*.65,size*1.14,size*.83,size*.15,k==='backpack'?'#936744':'#c4a575',.4);
   return;
  }
  const raw=detail&&!o.reserved&&resourceBundle(o.pack);
  if(raw&&sculptBundle({tri(a,b,c,color){
   const at=([i,j,z])=>[x+i,y+j,h+z];mesh.tri(at(a),at(b),at(c),color);
  }},raw,idNumber(o.id)/4294967296,1))return;
  const cols=o.reserved?['#91866d','#b0a087']:['#9b7650','#d5a175'];
  jewel(mesh,x,y,h,.21,.165,.28,cols[0],7,.4);
  mesh.box(x,y,h+.191,.125,.11,.058,cols[1],.4);
 }else if(kind==='ballista'){
  conveyance(mesh,kind,frame(x,y,h,o.angle??0),o.stage);
  if(o.stage<100||addWayfarerObject(mesh,'mini_ballista',x,y,h+.18,.89,(o.angle??0)+Math.PI/2))return;
  const box=localBoxes(mesh,x,y,h,Number.isFinite(o.angle)?o.angle:0);
  box(0,0,0,.42,.42,.15,'#675543');
  box(0,0,.14,.82,.15,.13,'#b68c55');
  box(.14,0,.22,.14,.71,.095,'#8d6844');
  for(const i of [-1,1])box(-.04,i*.24,.19,.15,.17,.215,'#5d5146');
 }else if(kind==='cart'||kind==='caravan'||kind==='stakes'){
  conveyance(mesh,kind,frame(x,y,h,kind==='stakes'?0:actorForward(o)));
 }else if(kind==='project'){
  for(const i of [-1,1])for(const j of [-1,1])mesh.box(x+i*.29,y+j*.29,h,.047,.047,.22,'#d7a466');
 }
}
