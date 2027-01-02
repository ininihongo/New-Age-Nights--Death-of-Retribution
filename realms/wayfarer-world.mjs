import {wayfarerMesh} from './wayfarer-static.mjs';
import {WAYFARER_PORTALS} from './wayfarer-portals.mjs';

// Visual aliases only: keep authoritative item and building IDs unchanged.
export const WAYFARER_BUILDINGS=Object.freeze({
 flag:'claim_flag',tent:'tent',hovel:'hut_level_1',house:'hovel_level_2',home:'house_level_3',
 farmstead:'farmstead',gatherer:'gatherer',granary:'granary',lumber:'lumberyard',mine:'mineshaft',store:'storehouse',
 well:'well',bakehouse:'bakehouse',smith:'blacksmith',bloomery:'bloomery',dyehouse:'dyehouse',
 glassworks:'glassworks',gristmill:'gristmill',joinery:'joinery',loomhouse:'loomhouse',pottery:'potters_kiln',
 tannery:'tannery',bank:'bank',cemetery:'cemetery',builder:'construction_hut',jail:'jail',market:'market',
 posthouse:'post_office',school:'school',tavern:'tavern',university:'university',range:'archery_range',
 armory:'armory',barracks:'barracks',warCommand:'command_tent',trapperYard:'trappers_yard',
 warTent:'war_tent',tower:'watchtower'
});
export const WAYFARER_FURNITURE=Object.freeze({
 cot:'cot',crib:'crib',seatBench:'sitting_bench',chair:'wooden_chair',stool:'wooden_stool',
 books:'bookcase',sack:'burlap_sack',bowl:'carved_bowl',jar:'clay_jar',barrel:'coopered_barrel',
 lectern:'reading_lectern',shelf:'wall_shelf',basket:'wicker_basket',chest:'wooden_chest',crate:'wooden_crate',
 table:'wooden_table',desk:'writing_desk',slate:'writing_slate',anvil:'anvil_fixture',forge:'forge_fixture',
 kiln:'kiln_fixture',loom:'loom_fixture',millstone:'millstone_fixture',mine:'mine_grate',wheel:'potters_wheel',
 hearth:'stone_hearth',rack:'tool_rack',vat:'wooden_vat',bench:'workshop_table',cart:'workshop_trolley',
 campaignMap:'campaign_relief_map',loaf:'display_bread',ledger:'ledger',scales:'merchant_scales',
 ore:'ore_display',target:'practice_target',counter:'shop_counter',log:'chopping_log',logs:'stacked_firewood',
 feedTrough:'livestock_trough',brazier:'brazier',lanternPost:'roadside_lantern_post',standingTorch:'standing_torch',
 wallSconce:'wall_torch_sconce'
});
export const WAYFARER_YARD=Object.freeze({
 handcart:'handcart',warRam:'battering_ram_deployed',warCatapult:'catapult_deployed',
 warTrebuchet:'trebuchet_deployed',musterBell:'muster_bell_deployed',warFire:'field_camp_campfire',
 timber:'timber_stack',baskets:'gathering_baskets',cookware:'outdoor_cookware',toolrack:'yard_tool_rack',
 wares:'market_wares_rack',ceramics:'ceramics_rack',firewood:'firewood_stack'
});
// Plane clipping is in local building coordinates and only affects the visual
// front shell. The actual doorway, leaf, contact IDs and navigation are unchanged.
function clip(poly,axis,sign,boundary,positive){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],u=(a[axis]-boundary)*sign,v=(b[axis]-boundary)*sign;
  const ai=positive?u>=0:u<0,bi=positive?v>=0:v<0;
  if(ai)out.push(a);
  if(ai!==bi){
   const t=u/(u-v);
   out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]);
  }
 }
 return out;
}
function carve(points,planes,emit){
 if(!planes||planes.some(([i,d,k])=>points.every(p=>(p[i]-k)*d<=0))){
  emit(points);return;
 }
 if(planes.every(([i,d,k])=>points.every(p=>(p[i]-k)*d>=0)))return;
 for(const [i,d,k] of planes){
  const outside=clip(points,i,d,k,false);
  if(outside.length>=3)emit(outside);
  points=clip(points,i,d,k,true);
  if(points.length<3)break;
 }
}
const finishMap=new Map(),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function winterColor(hex,amount){
 const key=hex+'/'+amount;
 let val=finishMap.get(key);
 if(val)return val;
 const base=parseInt(hex.slice(1),16),rgb=[(base>>>16)&255,(base>>>8)&255,base&255];
 val='#'+rgb.map((c,i)=>Math.round(c+( [226,233,230][i]-c)*amount).toString(16).padStart(2,'0')).join('');
 if(finishMap.size>256)finishMap.clear();
 finishMap.set(key,val);
 return val;
}
export function addWayfarerWorldMesh(mesh,id,x,y,z,angle,w,d,t,opts={}){
 if(mesh?.wayfarer!==true||!id||!Number.isFinite(x+y+z+angle+w+d+t)||Math.min(w,d,t)<=0)return false;
 const data=wayfarerMesh(id,opts.detail===false?'low':undefined);
 if(!data?.faces?.length)return false;
 const {points,faces,palette,bounds,materials}=data,[minx,miny,minz,maxx,maxy,maxz]=bounds;
 const turn=opts.front===true,sizeX=(turn?maxy-miny:maxx-minx)||1,sizeY=(turn?maxx-minx:maxy-miny)||1,sizeZ=opts.heightRange??((maxz-minz)||1);
 const sin=Math.sin(angle),cos=Math.cos(angle),cx=opts.anchorX??(minx+maxx)*.5,cy=opts.anchorY??(miny+maxy)*.5;
 const local=[];
 const world=[];
 const at=p=>[x+p[0]*cos-p[1]*sin,y+p[0]*sin+p[1]*cos,z+p[2]];
 for(let i=0;i<points.length;i+=3){
  let a=points[i]-cx,b=points[i+1]-cy;
  if(turn)[a,b]=[-b,a];
  a*=w/sizeX;b*=d/sizeY;
  // When a facade has a long canopy or other decoration, fit the wall
  // envelope separately. The decorative eaves can still project slightly.
  if(opts.frontFit)a=clamp(a*(a>=0?opts.frontFit[0]:opts.frontFit[1]),-w*.60,w*.67);
  const p=opts.localPoint?opts.localPoint(points[i],points[i+1],points[i+2]):[a,b,(points[i+2]-minz)*t/sizeZ];
  local.push(p);world.push(at(p));
 }
 const colors=palette.map((ink,i)=>{
  const name=materials?.[i];
  if(opts.ink){
   const override=opts.ink(name,ink);
   if(override===false)return null;
   if(typeof override==='string')ink=override;
  }
  return opts.snow>0&&/thatch|roof|slate|tile|linen/i.test(name??'')?winterColor(ink,opts.snow*.47):ink;
 });
 const planes=opts.portal,gate=opts.gate;
 for(let i=0;i<faces.length;i+=4){
  if(opts.only&&!opts.only.has(i/4)||opts.skip?.has(i/4))continue;
  const A=faces[i],B=faces[i+1],C=faces[i+2],ink=colors[faces[i+3]];
  if(!ink)continue;
  // A leaf is the shallow, central assembly. Posts and header stay in
  // place; only the leaf triangles rotate. Castle walls with walkable
  // tops retain their independent authoring and never run through this.
  if(gate){
   const right=gate.width>0?gate.width:.37;
   const p=[A,B,C].map(n=>local[n]);
   if(p.every(v=>Math.abs(v[0])<w*right&&Math.abs(v[1])<d*.36&&v[2]<t*.79)){
    const br=p.reduce((n,v)=>n+v[0],0)/3;
    const sign=br>=0?1:-1;
    // Every authored gate has separate left/right sets of planks.
    const g=sign,hinge=g*w*(gate.hinge??.38),ga=-g*gate.angle;
    const gc=Math.cos(ga),gs=Math.sin(ga);
    const corners=p.map(([u,v,h])=>at([hinge+(u-hinge)*gc-v*gs,(u-hinge)*gs+v*gc,h]));
    mesh.tri(corners[0],corners[1],corners[2],ink);continue;
   }
  }
  if(opts.cropFloor!==undefined){
   const poly=clip([local[A],local[B],local[C]],2,1,opts.cropFloor,true);
   for(let j=1;j+1<poly.length;j++)mesh.tri(at(poly[0]),at(poly[j]),at(poly[j+1]),ink);
   continue;
  }
  if(!planes){mesh.tri(world[A],world[B],world[C],ink);continue;}
  carve([local[A],local[B],local[C]],planes,list=>{
   const first=at(list[0]);
   for(let n=1;n+1<list.length;n++)mesh.tri(first,at(list[n]),at(list[n+1]),ink);
  });
 }
 return true;
}
const dryInk=(name)=>!/^(ember|fire|flame|glow|glowing_coal|water)(_|$)/i.test(name??'');
export function addWayfarerFixture(mesh,prop,x,y,h,angle){
 const {kind,w,d,t}=prop;
 const id=WAYFARER_FURNITURE[kind]??WAYFARER_YARD[kind];
 const dark=['hearth','brazier','wallSconce','standingTorch','lanternPost','feedTrough','forge','kiln'].includes(kind);
 // The renderer owns light/fuel and the game owns trough fill. Use the
 // imported fixture, not an always-lit/always-full prop from the catalog.
 const front=kind==='wallSconce';
 // Wooden chair's authored backrest is +Y, while fixture seating faces +Y
 // and expects the backrest at -Y. Rotate the art, not the fixture or sitter.
 const visualAngle=kind==='chair'?angle+Math.PI:angle;
 return addWayfarerWorldMesh(mesh,id,x,y,h,visualAngle,w,d,t,{front,ink:dark?dryInk:null});
}
const movingLeaves=new Map();
const exceptional=Object.freeze({
 mine:{face:.17,lateral:.7476,height:1.60,jamb:'#655d51'}
});
const shelters={tent:[1.42,1.20],warTent:[2.18,2.19],warCommand:[2.40,2.32]};
const span=(n,a,b,c,d)=>c+(n-a)*(d-c)/Math.max(.001,b-a);
function softOverhang(value,body,limit){
 const amount=Math.abs(value);
 return Math.sign(value)*(amount<=body?amount:body+(limit-body)*(1-Math.exp(-(amount-body)/Math.max(.02,limit-body))));
}
// Main body and doorway are separate anchors. The overall catalog AABB
// includes porch roofs, work benches, and landscape objects, so fitting the
// shell to that AABB separates the frame from the real doorway.
export function wayfarerEntrance(b,room,stories=1){
 const id=WAYFARER_BUILDINGS[b.type],source=id&&Object.hasOwn(WAYFARER_PORTALS,id)?WAYFARER_PORTALS[id]:null;
 if(!source)return null;
 const [bodyHalf,face,originalDoor,leaf,sill,lintel,triangles]=source;
 const {w,d,half}=room,side=Math.min(half,room.gap);
 const minY=wayfarerMesh(id).bounds[2],peak=wayfarerMesh(id).bounds[5];
 const trimHeight=clamp(.87+(lintel-sill)*.215,1.075,1.38),foot=.056;
 const reach=Math.min(.068,Math.max(.040,(originalDoor-face)*w/face)),doorX=w+reach;
 const fitScale=clamp(Math.sqrt(w/face*d/bodyHalf),.38,.90);
 // Preserve how far the authored roof/turret rises above the doorway,
 // while multistory homes must still cover their existing room levels.
 const top=Math.max(stories>1?stories*2+.22:1.65,trimHeight+(peak-lintel)*fitScale);
 const mapDepth=u=>u<=face?softOverhang(u*w/face,w,w+.22):
  u<=originalDoor?span(u,face,originalDoor,w,doorX):doorX+(w+.34-doorX)*(1-Math.exp(-(u-originalDoor)*w/face/Math.max(.06,w+.34-doorX)));
 const mapWidth=v=>{
  const a=Math.abs(v),sign=Math.sign(v);
  return sign*(a<=leaf?side*a/leaf:a<=bodyHalf?span(a,leaf,bodyHalf,side,d):
   d+.32*(1-Math.exp(-(a-bodyHalf)*d/bodyHalf/.32)));
 };
 const mapRise=z=>z<=sill?span(z,minY,sill,0,foot):z<=lintel?span(z,sill,lintel,foot,trimHeight):
  span(z,lintel,peak,trimHeight,top);
 if(!movingLeaves.has(id))movingLeaves.set(id,new Set(triangles));
 return {id,side,doorX,trimHeight,foot,leaf,bodyHalf,originalDoor,face,peak,top,faces:movingLeaves.get(id),
  map:(x,y,z)=>[mapDepth(-y),mapWidth(x),mapRise(z)]};
}
export function addWayfarerExterior(mesh,b,h,angle,room,storyCount,tentHeight,snow){
 if(mesh?.wayfarer!==true||b.campTent||!(b.hp>0)||!WAYFARER_BUILDINGS[b.type])return false;
 const id=WAYFARER_BUILDINGS[b.type],{w,d,gap}=room;
 if(b.type==='flag')return addWayfarerWorldMesh(mesh,id,b.x,b.y,h,0,.78,.38,1.56,{
  anchorX:0,anchorY:0,ink:(name)=>name==='Berry'?b.factionColor??'#d08257':null
 });
 if(b.type==='well'){
  const s=b.roomDesign===1?1.5:1;
  return addWayfarerWorldMesh(mesh,id,b.x,b.y,h,angle,1.32*s,1.32*s,1.53*s,{snow});
 }
 const seat=wayfarerEntrance(b,room,storyCount);
 if(seat){
  // Leave the frame in the shell; only the supplied moving leaf/slats/knob
  // are drawn in the opaque interaction layer. Carve any backing face.
  const {side,trimHeight}=seat;
  const portal=[[0,1,w-.19],[1,1,-side+.008],[1,-1,side-.008],[2,-1,trimHeight+.012]];
  return addWayfarerWorldMesh(mesh,id,b.x,b.y,h,angle,w*2,d*2,seat.top,{snow,portal,localPoint:seat.map,skip:seat.faces});
 }
 if(tentHeight){
  const [face,body]=shelters[b.type]??shelters.tent,source=wayfarerMesh(id);
  const top=tentHeight,door=Math.min(1.14,top*.74);
  const localPoint=(x,y,z)=>[
   softOverhang(-y*w/face,w,w+.20),softOverhang(x*d/body,d,d+.31),
   (z-source.bounds[2])*top/(source.bounds[5]-source.bounds[2])];
  return addWayfarerWorldMesh(mesh,id,b.x,b.y,h,angle,w*2,d*2,top,{
   snow,localPoint,portal:[[0,1,w-.14],[1,1,-gap],[1,-1,gap],[2,-1,door]],
   ink:name=>name==='Inside_Tent'?false:null
  });
 }
 const special=exceptional[b.type],source=wayfarerMesh(id);
 if(special&&source){
  const top=special.height*(b.roomDesign===1?1.08:1);
  const localPoint=(x,y,z)=>{
   const u=w+(-y-special.face)*2*w/(2.123+special.face),side=Math.min(room.half,gap);
   return [softOverhang(u,w,w+.36),softOverhang(x*side/special.lateral,d,d+.13),
    z<=1.904?z*1.16/1.904:span(z,1.904,source.bounds[5],1.16,top)];
  };
  const side=Math.min(room.half,gap);
  const portal=[[0,1,w-.27],[1,1,-side],[1,-1,side],[2,-1,Math.min(top,.99)]];
  return addWayfarerWorldMesh(mesh,id,b.x,b.y,h,angle,w*2,d*2,top,{snow,localPoint,portal,ink:name=>name==='Soot'?false:null});
 }
 return false;
}
export function addWayfarerDoor(mesh,b,h,angle,room,storyCount,enabled){
 if(!enabled)return false;
 const seat=wayfarerEntrance(b,room,storyCount);
 if(!seat)return false;
 // The supplied handle is on +Y. Retain it and hinge the leaf on −Y.
 const theta=b.door?.open?Math.PI/2:0,c=Math.cos(theta),s=Math.sin(theta),pin=-seat.side+.016;
 const localPoint=(x,y,z)=>{
  const p=seat.map(x,y,z),u=p[0]-seat.doorX,v=p[1]-pin;
  return [seat.doorX+u*c+v*s,pin-u*s+v*c,p[2]];
 };
 // Door rendering uses an independent opaque/pickable mesh.
 const view=mesh.wayfarer;mesh.wayfarer=true;
 try{
  return addWayfarerWorldMesh(mesh,seat.id,b.x,b.y,h,angle,room.w*2,room.d*2,seat.top,
   {localPoint,only:seat.faces,ink:b.door?.locked?(name,ink)=>name==='Bronze'?'#9e8050':winterColor(ink,.018):null});
 }finally{mesh.wayfarer=view;}
}
export function addWayfarerServiceEntrance(box,b,room){
 const shell=Object.hasOwn(exceptional,b.type)?exceptional[b.type]:null;
 if(!shell)return false;
 const gap=Math.min(room.half,room.gap),low=b.type==='cemetery',z=low?.60:1.13;
 const width=low?.084:.11,ink=shell.jamb;
 // Open worksites and towers didn't ship a ground door. Give their existing
 // gameplay threshold a short apron and actual jambs rather than floating a door.
 box(room.w-.10,0,.006,.32,gap*2+.24,.035,'#80786b');
 for(const side of [-1,1]){
  box(room.w-.025,side*(gap+.044),.028,.14,width,z,ink);
  box(room.w-.13,side*(gap+.10),.028,.21,.25,low?.44:1.02,ink);
 }
 if(!low)box(room.w-.025,0,z,.16,gap*2+.18,.074,ink);
 return true;
}
// These source objects don't contain ground-floor entrances. Keep the
// playable rooms; attach the authored landmark instead of hanging a door
// in a furnace opening, at the foot of a ladder, or in an open burial plot.
export function addWayfarerWorksiteLandmark(mesh,b,h,angle,w,d){
 if(b.type!=='bloomery'&&b.type!=='pottery')return false;
 const u=w*.40,v=d*.83,x=b.x+u*Math.cos(angle)-v*Math.sin(angle),y=b.y+u*Math.sin(angle)+v*Math.cos(angle);
 const tall=b.type==='bloomery'?1.28:.94;
 return addWayfarerWorldMesh(mesh,WAYFARER_BUILDINGS[b.type],x,y,h,angle,w*1.16,d*.86,tall,{
  front:true,ink:name=>/^(Ember|Fire)$/i.test(name)?false:null
 });
}
export function addWayfarerTowerCap(mesh,b,h,angle,w,d,snow){
 if(b.type!=='tower'||!mesh.wayfarer||mesh.wayfarerShell===false)return false;
 return addWayfarerWorldMesh(mesh,'watchtower',b.x,b.y,h,angle,w*2,d*2,3.98,{
  snow,cropFloor:1.975,
  localPoint:(x,y,z)=>[softOverhang(-y*w/1.02,w,w+.16),softOverhang(x*d/.99,d,d+.19),
   z<2.69?z*2/2.69:span(z,2.69,4.97,2,3.98)]
 });
}
export function addWayfarerMarketStall(mesh,o,h){
 return addWayfarerWorldMesh(mesh,'market_stall',o.x,o.y,h,o.angle??0,1.30,.83,1.24,{front:true});
}
export function addWayfarerCemetery(mesh,o,h){
 // A grave mesh cannot represent collapsed or backfilled states.
 if(o.kind!=='grave'||o.state!=='occupied')return false;
 if(!addWayfarerWorldMesh(mesh,'cemetery_grave',o.x,o.y,h,0,.322,.436,.090,{heightRange:.255,ink:(name)=>name!=='Limestone'}))return false;
 addWayfarerWorldMesh(mesh,'wooden_grave_marker',o.x,o.y-.147,h+.026,0,.205,.064,.398);
 return true;
}

export function addWayfarerGate(mesh,o,x,y,h,angle,length,depth,height){
 const isPen=o.campPen||o.civicPen||o.layer==='livestock-pen';
 const id=isPen?'pen_gate':o.gate.span==='double'?'double_gate':o.warCamp?'field_camp_gate':
  o.kind==='stone'?'stone_gate':'wooden_gate';
 const theta=(o.gate.open?1-clamp(o.gateClose??0,0,1):0)*Math.PI/2;
 // Exclude the hinge and frame, even when gate planks span the full depth.
 return addWayfarerWorldMesh(mesh,id,x,y,h,angle,length,depth,height,theta>0?{
  gate:{angle:theta,width:.432,hinge:.38}
 }:{});
}
