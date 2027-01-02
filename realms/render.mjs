import {volumetricTerrainActive} from './world.mjs';
import {boatSpec,boatActorLift} from './boats.mjs';
import {drawBoatFlat} from './boat-art.mjs';
import {HUMANOID_GAIT_RATE,HUMANOID_VISUAL_REACH} from './procedural-locomotion.mjs';
import {gutterDeckSurface} from './subclass-gutter.mjs';
import {realmSwimLift,realmSiltDepth} from './subclass-respiration.mjs';
import {shallowWaterLift} from './subclass-piling.mjs';
import {drawSupplyParcel} from './subclass-supply-art.mjs';
import {classPropKind,classPropInBag} from './subclass-props.mjs';
import {drawGlassChandelier,drawGlassShards} from './subclass-glass-art.mjs';
import {drawSubclassScoutRows} from './subclass-scout-art.mjs';
import {drawClassicSubclassTrap} from './subclass-trap-art.mjs';
import {jailLayout} from './jail.mjs';
import {chieftainArt,drawClassicChief,hostileBodyArt} from './hostile-visuals.mjs';
import {livestockAnimals} from './husbandry.mjs';
import {drawClassicLivestock,livestockLeashPairs,drawClassicLivestockLeash} from './husbandry-art.mjs';
import {drawElementalEffects,elementalChannelRows,elementalAmbientAirRow,visibleChannelAtmospheres} from './elemental-effects.mjs';
import {elementalGolemActors,drawClassicGolem,addReliefGolem,elementalGolemProjection,elementalGolemPoint} from './elemental-golems.mjs';
import {cemeteryScene,realmElementalChannelVisual,realmElementalEffects,realmProjectileHeight,realmProjectileSlope,realmSubclassTrapView,realmSubclassScoutView,realmSubclassGlassDropView,realmSubclassSupplyView} from './sim.mjs';
import {constructionVisual,addConstructionArt,addLinearConstructionArt,siteArtStamp,linearArtStamp} from './construction-art.mjs';
import {playerStallMarks} from './player-stalls.mjs';
import {createCameraClearance} from './camera-clearance.mjs';
import {workedRoadHex} from './worked-road.mjs';
import {standingTimber,rootedTimber,timberKind} from './wildwood.mjs';
import {soilShadeBand,soilWetShadeBand,soilPaintRevision} from './soil-moisture.mjs';
import {classicGroundBump} from './ground-bump.mjs';
import {fineSnowSurface,withBuildingQueries} from './world.mjs';
import {fineSnowRelief,snowDiamondPlan,connectedSnowPlan} from './terrain3d.mjs';
import {drawResourceSprite,resourceBundle,grassUniformScale,grassHabitat,grassModel,paintFoliageFlat,woodlandCoverAt,foliageVisible} from './resource-art.mjs';
import {appendExplorationHexPath,chartedHex,chartedWorld,settledSnowHexes} from './exploration-hex.mjs';
import {resourceBaseDesign,resourceDesignSeed,resourceDesignStyle} from './resource-designs.mjs';
import {contactPaint,createFlatContact} from './object-contact.mjs';
import {FORT_WIDTH,fortStair} from './fortifications.mjs';
import {sampleActorWork,workCargoInk,workLogStack,withoutActorWork} from './work-visual.mjs';
import {fineWaterCell,fineWaterParentCells,fineWaterView} from './fine-water.mjs';
import {excavationSolid,excavationWaterLevel,excavationLevel,fineTerrainActive,fineColumnHeight,fineCornerColumns,fineTerrainMaterial,groundHeight} from './world.mjs';
import {createSightFades,sightViewKey} from './sight-fades.mjs';
import {territoryAt,territoryCells} from './territory.mjs';
import {hexKey,hexesOverRect,hexCenter,hexCorners,neighbors as groundHexNeighbors,streamingHex,terrainHex,worldHex,CHUNK_HEX_RADIUS,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';
import {foundationBodyScale} from './character-foundations.mjs';
import {soulSceneActors,soulSpectral,soulGhostVisible,soulHue,soulVesselLabel,drawClassicSoul} from './soul-visual.mjs';
import {warCampObjects} from './war-camp.mjs';
import {effectiveRealmDarkness,realmLights,realmManaLight,paintRealmLightMap,paintRealmSpellHighlights} from './realm-lighting.mjs';
import {channelVisualKind,drawClassicChannel} from "./channel-fx.mjs";
import {drawAbilityFx,spellProjectileInk} from "./ability-fx.mjs";
import {paintFootSplashes} from './foot-splash.mjs';
import {roadFinish,classicRoadStroke,classicRoadHex,classicRoadJoint} from './road-surfaces.mjs';
import {roadLinePoints} from './road-alignment.mjs';
import {factionVisuals} from './factions.mjs';
import {impactSpace} from "./impact-audio.mjs";
import {paintWorldPrecipitation} from './precipitation.mjs';
import {fogShown,fogStamp} from './distance-fog.mjs';
import {hostileRankLabel,isWildPackAlpha,wildType,oozeMass,oozeTint} from './wildlife.mjs';
import {architectureStyle,architectureOutline,architectureDoorless,architectureTent,campTentProfile,entranceSign,buildingSconce,buildingSconceWorld,noticePosterStages,noticePosterLayout} from './architecture.mjs';
import {addEquipmentModel,actorEquipment,workUsesEquipment,attackAnimationClock,meleeVisualHeading,meleeComboPose,kickMotion,humanHeadShape,humanVisual,resourceVisualScale,treeFallPose,TREE_FALL_SECONDS,architectureFurnishings,addFurnitureModel,addYardProp,drawYardProp,drawEntrancePlaque,drawPortableLightModel,drawPlacedLightModelFlat} from './assets3d.mjs';
import {drawMarchPennant,marchBanners} from './march.mjs';
import {roadLandHexesForCell,roadBodyCell,bridgeJointWidth,REALM_BIOMES,REALM_FLORA,realmBiomeAt,SIDE,chunkAt,terrain,hash,resourceNodeAt,resourceNodesAt,resourceForInstance,roadAt,roadTier,sitesFor,waterTile,cellKey,distance,surfaceAt,marineWaterAt,tidalCell,tideLevel,waterSurfaceLevel,waterAt,voxelType,realmClimate,realmNightShade,realmCalendarTime,DAY,roadSurfaceHeight} from './world.mjs';
import {realmPackPose,REALM_PLAY_RATE,realmSneaking,realmSneakVisible,realmCanSee,realmShowsStructure,visiblePortableLight,explored,constructionCarriers,roomBounds,doorPoint,inRoom,buildingAngle,houseSpec,houseLevel,matchingHouseFloor,yardPropAt,outdoorFurnitureView,corpseOnGround,corpseOnActor,corpseCarryPose,bodyCartViews,bodyCartAppearance,RESCUE_SECONDS} from './sim.mjs';
import {reliefEditIndex,reliefLocalGroundStamp,fineWaterDrawLevel,fineWaterFootprint,fineOceanCrest,fineTerrainDyes,tileElevation,waterRenderHead,smoothWaterColor as waterColor,smoothWaterOpacity as waterOpacity,waterBlend,waterBlendDuration,waterTravelDuration,waterSightSnapshot,waterMix,regionMapStamp,bridgeRenderCell} from './terrain3d.mjs';
import {ROOM_HEIGHT,reliefHeight,reliefProject} from './terrain3d.mjs';
const seasonGround=[
 {sand:'#b8aa83',grass:'#759258',forest:'#4a754c',hill:'#86815e',peak:'#92968a'},
 {sand:'#c4ae7c',grass:'#858a52',forest:'#52734a',hill:'#93835c',peak:'#a09b83'},
 {sand:'#ad9171',grass:'#998456',forest:'#785a43',hill:'#8b735c',peak:'#8c8b83'},
 {sand:'#989e96',grass:'#89968c',forest:'#647b75',hill:'#859299',peak:'#afb9bf'}
];
const smooth=(lo,hi,v)=>{const t=Math.max(0,Math.min(1,(v-lo)/(hi-lo)));return t*t*(3-2*t);};
const lerp=(a,b,w)=>a+(b-a)*w;
const colorVector=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
const blendVector=(a,b,w)=>[lerp(a[0],b[0],w),lerp(a[1],b[1],w),lerp(a[2],b[2],w)];
const clampColor=c=>Math.min(1,Math.max(0,c));
const fertileEarth=colorVector('#766048'),wetEarth=colorVector('#504438');
const soilTints={seabed:colorVector('#4e615a'),shoal:colorVector('#9c966d'),mud:colorVector('#544d3b'),stone:colorVector('#777e7e'),rubble:colorVector('#92948a'),snow:colorVector('#e4eff0')};
const groundKinds=['sand','grass','forest','hill','peak'];
const groundOffsets=hexCorners(0,0,TERRAIN_HEX_RADIUS);
const groundSlopeAxes=groundHexNeighbors.map(([q,r])=>hexCenter(q,r,TERRAIN_HEX_RADIUS));
const groundDets=groundOffsets.map((a,i)=>{
 const b=groundOffsets[(i+1)%6];return 1/(a.x*b.y-a.y*b.x);
});
const groundFieldCorners=[[5,0],[0,1],[1,2],[2,3],[3,4],[4,5]];
const groundWedge=(dx,dy)=>Math.floor((Math.atan2(dy,dx)*3/Math.PI+.5+6)%6);
// Interpolate seed detail across an axial lattice too: no square grain or
// diagonal seams reintroduced from a lower-frequency color overlay.
function groundField(s,x,y,span,channel){
 if(volumetricTerrainActive(s)){
  const u=x/span,v=y/span,a=Math.floor(u),b=Math.floor(v),dx=smooth(0,1,u-a),dy=smooth(0,1,v-b);
  return lerp(lerp(hash(s.seed,a,b,channel),hash(s.seed,a+1,b,channel),dx),lerp(hash(s.seed,a,b+1,channel),hash(s.seed,a+1,b+1,channel),dx),dy);
 }
 const radius=span/Math.sqrt(3),[q,r]=worldHex(x,y,radius),center=hexCenter(q,r,radius);
 const scale=TERRAIN_HEX_RADIUS/radius,dx=(x-center.x)*scale,dy=(y-center.y)*scale,i=groundWedge(dx,dy);
 const a=groundOffsets[i],b=groundOffsets[(i+1)%6],inv=groundDets[i];
 const u=(dx*b.y-dy*b.x)*inv,v=(a.x*dy-a.y*dx)*inv,mid=hash(s.seed,q,r,channel);
 const corner=k=>groundFieldCorners[k].reduce((n,j)=>n+hash(s.seed,q+groundHexNeighbors[j][0],r+groundHexNeighbors[j][1],channel),mid)/3;
 return (1-u-v)*mid+u*corner(i)+v*corner((i+1)%6);
}
const groundBanks=new WeakMap(),soilStamps=new WeakMap();
// Coarse render jobs include one tile of margin so shared vertex colors
// invalidate on both sides of a soil or road boundary.
export function groundSoilStamp(s,l,t,r,b){
 if(s.fineSoilVersion!==1)return '';
 const a=Math.floor((l-1)/4),d=Math.floor((r+1)/4),u=Math.floor((t-1)/4),v=Math.floor((b+1)/4);
 const version=s.soilPaintVersion??0,map=s.soilPaint,tag=a+':'+u+':'+d+':'+v;
 let bank=soilStamps.get(s);
 if(!bank||bank.version!==version||bank.map!==map){bank={version,map,values:new Map()};soilStamps.set(s,bank);}
 const existing=bank.values.get(tag);if(existing!==undefined)return existing;
 let out='';
 for(let y=u;y<=v;y++)for(let x=a;x<=d;x++)out+=soilPaintRevision(s,x,y).toString(36)+'.';
 if(bank.values.size>4096)bank.values.clear();
 bank.values.set(tag,out);return out;
}
const tintGround=(rgb,dye)=>dye?.[3]?rgb.map((v,i)=>clampColor(v*(1-dye[3])+dye[i])):rgb;
// One palette per hex center and six shared corners. Season and material
// colors use the hex's real surface height; the slope comes from the six
// actual neighboring columns, including translated earth and excavations.
export function makeGroundShading(s,climate,snow=Math.round(climate.snowCover*12)/12,fade=Math.round(climate.blend*12)/12){
 const key=[s.seed,s.settlementGen,s.biomeEcology,s.directed,s.retribution,s.fineSoilVersion,s.geology?.revision,s.geology?.drift,s.geology?.version,s.waterVolumeVersion,s.waterBodyVolume,s.waterPacking,s.volumetricTerrainVersion,climate.index,climate.blendTo,snow,fade,
  (s.atlas??[]).map(a=>[a.seed,a.gen,a.dx,a.dy,a.l,a.t,a.r,a.b,a.west,a.east,a.north,a.south,a.geology?.revision,a.geology?.drift]).join(';')].join('/');
 const index=reliefEditIndex(s);
 let hold=groundBanks.get(s);
 if(hold&&hold.key===key&&hold.earth===s.fineEarth&&hold.atlas===s.atlas&&hold.geo===s.geology){hold.index=index;hold.trim();return hold.shade;}
 const colors=new Map(),heights=new Map(),palettes=new Map();
 const p=Object.fromEntries(groundKinds.map(k=>[k,blendVector(colorVector(seasonGround[climate.index][k]),colorVector(seasonGround[climate.blendTo][k]),fade)]));
 const bed=(q,r)=>{
  const c=hexCenter(q,r,TERRAIN_HEX_RADIUS),id=hexKey(q,r),stamp=reliefLocalGroundStamp(hold.index,c.x,c.y);let info=heights.get(id);if(info?.stamp===stamp)return info;
  const fine=fineTerrainActive(s,c.x,c.y);
  info={...c,fine,stamp,h:fine?fineColumnHeight(s,q,r):groundHeight(s,c.x,c.y)};
  heights.set(id,info);return info;
 };
 const pigment=(q,r,light)=>{

  const {x,y,h,fine,stamp}=bed(q,r),soil=s.fineSoilVersion===1?soilShadeBand(s,x,y):null;
  const wet=soil===null?0:soilWetShadeBand(s,q,r);
  const id=hexKey(q,r)+(light?'+':'-')+(soil??'')+':'+wet;let cached=colors.get(id);if(cached?.stamp===stamp)return cached.rgb;let rgb;
  const kind=terrain(s,x,y),ecology=realmBiomeAt(s,x,y,kind);
  const u=Math.floor(x),v=Math.floor(y),square=cellKey(u,v);
  const material=workedRoadHex(s,q,r)?'road':fine?fineTerrainMaterial(s,q,r).type:voxelType(s,u,v);
  const forest=Number(kind==='forest'),river=Number(kind==='river');
  const moisture=Math.max(0,Math.min(1,.21+.51*forest+.15*river+.26*(groundField(s,x,y,11,811)-.5)));
  const detail=groundField(s,x,y,3,812)-.5;
  const fineEdit=s.fineEarth?.[hexKey(q,r)],cut=Math.max(0,-(s.tileEarth?.[square]??0)-(fineEdit?.n??0));
  let dx=0,dy=0,curvature=0;
  for(let i=0;i<6;i++){
   const [a,b]=groundHexNeighbors[i],d=bed(q+a,r+b).h-h,axis=groundSlopeAxes[i];
   dx+=d*axis.x;dy+=d*axis.y;curvature+=d/6;
  }
  // The hex neighbors are half a world unit away, so their squared
  // projected lengths sum to 3/4 in both axes.
  dx*=4/3;dy*=4/3;
  const slope=Math.hypot(dx,dy),coast=(1-smooth(.10,.43,h))*smooth(-.30,-.01,h);
  const high=smooth(.68,1.92,h),alpine=smooth(1.42,2.63,h);
  const rock=Math.max(material==='stone'?.78:0,.68*alpine+.26*smooth(.18,1.15,slope));
  rgb=blendVector(p.grass,p.forest,moisture);
  const tint=REALM_BIOMES[ecology]?.ground;if(tint)rgb=blendVector(rgb,tint,.38);
  if(soil!==null&&material!=='road'){
   // Bare-earth pigment is the base; vegetation colors appear only
   // where the soil health permits growth.
   const dirt=soil===0?wetEarth:fertileEarth;
   rgb=blendVector(dirt,rgb,Math.max(0,Math.min(1,(soil-1)/2))*(kind==='sand'?.32:1));
  }
  rgb=blendVector(rgb,p.hill,high*.84);
  rgb=blendVector(rgb,p.peak,alpine*.90);
  rgb=blendVector(rgb,p.sand,coast*.97);
  rgb=blendVector(rgb,soilTints.shoal,river*.19*smooth(.24,1.15,h));
  rgb=blendVector(rgb,soilTints.mud,Math.min(.40,cut*.033));
  if(fineEdit?.surfaceWear&&material!=='road'){
   const wear=fineEdit.surfaceWear;
   rgb=blendVector(rgb,wear==='charred'?colorVector('#52443a'):wear==='silt'?colorVector('#75644f'):colorVector('#a09576'),wear==='charred'?.62:wear==='silt'?.54:.45);
  }
  rgb=blendVector(rgb,soilTints.stone,rock);
  if(material==='rubble')rgb=blendVector(rgb,soilTints.rubble,.83);
  if(fineEdit?.karstPart&&fineEdit.karstPart!=='gallery'&&cut>4)
   rgb=blendVector(rgb,material==='stone'||material==='mineral'?colorVector('#666056'):colorVector('#5c4d39'),Math.min(.86,.45+cut*.027));
  else rgb=blendVector(rgb,soilTints.seabed,(1-smooth(-.47,.09,h))*.93);
  rgb=blendVector(rgb,soilTints.snow,snow*smooth(-.02,.58,h)*(.65+.24*alpine-.16*forest));
  if(wet&&material!=='road')rgb=rgb.map((v,i)=>v*(1-wet*[.039,.036,.028][i]));
  const len=Math.hypot(dx*2.55,dy*2.55,1),facing=(.73+1.18*dx+1.30*dy)/len;
  const grade=light?1+Math.max(-.56,Math.min(.25,(facing-.73)*.93))+
   Math.max(-.24,Math.min(.12,-curvature*.54))+detail*.075:1+detail*.045;
  rgb=rgb.map(v=>clampColor(v*grade));colors.set(id,{stamp,rgb});
  return rgb;
 };
 function hex(q,r,light=true){
  const c=bed(q,r);
  const changes=s.fineSoilVersion===1?groundSoilStamp(s,c.x,c.y,c.x,c.y):'';
  const id=hexKey(q,r)+(light?'+':'-'),tag=c.stamp+'/'+changes;let ink=palettes.get(id);if(ink?.tag===tag)return ink;
  const dye=c.fine||workedRoadHex(s,q,r)||groundHexNeighbors.some(([a,b])=>workedRoadHex(s,q+a,r+b))?fineTerrainDyes(s,q,r):null;
  const corners=groundOffsets.map((_,i)=>{
   const near=fineCornerColumns(q,r,i);
   const inks=near.map(([a,b])=>pigment(a,b,light));
   // The same three incident cells must agree on whether a boundary
   // vertex has a mineral tint, including at a legacy/modern atlas seam.
   const finer=dye??near.reduce((found,[a,b])=>{
    if(found||!bed(a,b).fine)return found;
    const n=bed(a,b),vx=c.x+groundOffsets[i].x,vy=c.y+groundOffsets[i].y;
    const j=groundOffsets.findIndex(o=>Math.abs(n.x+o.x-vx)+Math.abs(n.y+o.y-vy)<1e-6);
    return j<0?null:{borrowed:fineTerrainDyes(s,a,b).corners[j]};
   },null);
   return tintGround(inks[0].map((_,i)=>(inks[0][i]+inks[1][i]+inks[2][i])/3),finer?.borrowed??finer?.corners[i]);
  });
  ink={tag,x:c.x,y:c.y,center:tintGround(pigment(q,r,light),dye?.dye),corners};
  palettes.set(id,ink);return ink;
 }
 function shade(x,y,light=true){
  const [q,r]=terrainHex(x,y);
  return sampleGroundHex(hex(q,r,light),x,y);
 }
 shade.hex=hex;
 hold={key,index,earth:s.fineEarth,atlas:s.atlas,geo:s.geology,shade,trim:()=>{
  // Bounded local reuse avoids an entire palette restart as a large view
  // crosses the old 22k threshold. Each palette is deterministic.
  for(const [bank,limit] of [[heights,16000],[colors,24000],[palettes,16000]])if(bank.size>limit){
   let n=bank.size-limit+2048;for(const k of bank.keys()){bank.delete(k);if(--n<=0)break;}
  }
 }};groundBanks.set(s,hold);
 return shade;
}
export function sampleGroundHex(ink,x,y,out=null,k=0){
 const dx=x-ink.x,dy=y-ink.y,i=groundWedge(dx,dy),j=(i+1)%6;
 const a=groundOffsets[i],b=groundOffsets[j],inv=groundDets[i];
 const u=(dx*b.y-dy*b.x)*inv,v=(a.x*dy-a.y*dx)*inv,w=1-u-v;
 const c=ink.corners[i],d=ink.corners[j],m=ink.center;
 if(out){
  for(let i=0;i<3;i++)out[k+i]=(m[i]*w+c[i]*u+d[i]*v)*255;
  return;
 }
 return [m[0]*w+c[0]*u+d[0]*v,m[1]*w+c[1]*u+d[1]*v,m[2]*w+c[2]*u+d[2]*v];
}
const groundCss=(r,g,b)=>'rgb('+Math.round(r*255)+','+Math.round(g*255)+','+Math.round(b*255)+')';
const leafColors=[['#335941','#57905c','#577d4b','#eea29f'],['#33523b','#618551','#627a40','#e4a75f'],['#6f492d','#ab7546','#835831','#e5a358'],['#425b51','#648074','#647567','#a8ac92']];
function seasonColor(a,b,t){
 const u=parseInt(a.slice(1),16),v=parseInt(b.slice(1),16);
 return '#'+[16,8,0].map(k=>Math.round(((u>>k)&255)*(1-t)+((v>>k)&255)*t).toString(16).padStart(2,'0')).join('');
}
const roofs={well:'#83a4a2',gatherer:'#809860',flag:'#d6a25f',tent:'#d3b473',hovel:'#9f7653',house:'#a4754a',home:'#b96e4e',lumber:'#b18c5b',mine:'#6b7485',store:'#8c7e56',market:'#bd7854',bank:'#a49673',tavern:'#874931',school:'#42625d',smith:'#826971',barracks:'#a54e43',range:'#7f913e',university:'#7779a4',tower:'#9da6a3'};
const br={gatherer:'❋',flag:'⚑',tent:'⌂',builder:'⚒',hovel:'⌂',house:'⌂',home:'⌂',lumber:'Ⅱ',mine:'⛏',store:'▣',market:'✦',bank:'◎',tavern:'♨',school:'▤',smith:'⚒',barracks:'✶',range:'⌖',university:'✧',tower:'▥'};
const roads={dirt:'#ab936a',wood:'#97654e',stone:'#b1ad9c'};
function dot(ctx,x,y,r,col){ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
function ellipse(ctx,x,y,w,h,col){ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();}
function stroke(ctx,x,y,x2,y2,col,w){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();}
function shape(ctx,points,col){ctx.fillStyle=col;ctx.beginPath();for(let i=0;i<points.length;i++)i?ctx.lineTo(...points[i]):ctx.moveTo(...points[i]);ctx.closePath();ctx.fill();}
function label(ctx,msg,x,y,font=12,col='#eee3c9',alignment='center'){
 ctx.textAlign=alignment;ctx.font='600 '+font+'px system-ui';ctx.lineWidth=3;ctx.strokeStyle='#111d20e1';
 ctx.strokeText(msg,x,y);ctx.fillStyle=col;ctx.fillText(msg,x,y);
}
// The server reports remaining rescue time in real seconds. It is not
// tied to the rendering clock, speed settings, or a local death prediction.
export function downedCountdown(o,eye){
 const r=o?.rescue;
 if(!o||!eye||!(o.role>=2)||o.dead||o.ghost||
    r?.state!=='downed'||!Number.isFinite(r.remaining)||r.remaining<=0)return null;
 const duration=Number.isFinite(r.duration)&&r.duration>0?r.duration:RESCUE_SECONDS;
 const left=Math.min(r.remaining,duration),seconds=Math.ceil(left);
 return {fraction:left/duration,seconds,text:Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')};
}
export function drawDownedCountdown(ctx,x,y,scale,q){
 const width=Math.max(43,Math.min(76,scale*1.68)),height=Math.max(5,Math.min(7,scale*.22));
 const sx=Math.round(x-width/2),sy=Math.round(y);
 ctx.save();
 ctx.fillStyle='#171319';ctx.fillRect(sx-1,sy-1,width+2,height+2);
 ctx.fillStyle='#53333e';ctx.fillRect(sx,sy,width,height);
 ctx.fillStyle=q.seconds<=30?'#ff756f':q.seconds<=60?'#ffc078':'#f4cc8f';
 ctx.fillRect(sx,sy,Math.max(1,width*q.fraction),height);
 label(ctx,q.text,x,sy-4,Math.max(10,Math.min(13,scale*.44)),'#fff3de');
 ctx.restore();
}
function classicHumanFace(ctx,look,ink,armor,x,y,r,facing,child=false){
 const [jaw,brow,length,cheek]=humanHeadShape(look),fx=r*ink.face;
 const h=y-r*.61,w=fx*.40*brow,height=r*.38*length;
 const sign=Math.cos(facing)<0?-1:1;
 const hair=ink.hair,long=['shoulder','locks','long-waves'].includes(look.hair);
 const hat=armor==='armor',hood=armor==='robes';
 if(long&&!hat)ellipse(ctx,x,h+r*(look.hair==='long-waves'?.39:.27),w*(look.hair==='long-waves'?1.40:1.26),height*(look.hair==='long-waves'?1.58:1.34),hair);
 if(['square','heart','angular','diamond','pear','soft-square'].includes(look.head)){
  shape(ctx,[[x-w*.74,h-height],[x+w*.74,h-height],[x+w,h-height*(look.head==='diamond'?.30:.09)],[x+w*jaw*.76,h+height*.80],[x-w*jaw*.76,h+height*.80],[x-w,h-height*(look.head==='diamond'?.30:.09)]],ink.skin);
 }else ellipse(ctx,x,h,w,height,ink.skin);
 if(hat){
  ellipse(ctx,x,h-height*.58,w*1.16,height*.64,'#9cafb4');
  stroke(ctx,x-w,h-height*.10,x+w,h-height*.10,'#526674',Math.max(.65,r*.14));
 }else if(hood){
  ellipse(ctx,x,h-height*.65,w*1.20,height*.63,'#78639c');
  for(const d of [-1,1])stroke(ctx,x+d*w*.94,h-height*.9,x+d*w*.80,h+height*.76,'#655386',Math.max(.50,r*.12));
 }else if(look.hair!=='bald'){
  const k=look.hair==='cropped'?.38:look.hair==='curly'?.77:.55;
  ellipse(ctx,x,h-height*.63,w*1.03,height*k,hair);
  if(look.hair==='sidepart')ellipse(ctx,x+sign*w*.34,h-height*.80,w*.70,height*.29,hair);
  if(look.hair==='swept')ellipse(ctx,x-sign*w*.26,h-height*.89,w*.78,height*.31,hair);
  if(look.hair==='braid'||look.hair==='ponytail')stroke(ctx,x-sign*w*.67,h-height*.34,x-sign*w*.97,h+height*1.39,hair,Math.max(.65,r*(look.hair==='braid'?.16:.23)));
  if(look.hair==='bun')dot(ctx,x-sign*w*.82,h-height*.97,r*.18,hair);
  if(look.hair==='crest'||look.hair==='undercut')ellipse(ctx,x+sign*w*.14,h-height*1.09,w*(look.hair==='crest'?.37:.65),height*.55,hair);
  if(look.hair==='curly')for(let i=-1;i<=1;i++)dot(ctx,x+w*.63*i,h-height*(i===0?.96:.77),r*.13,hair);
  if(look.hair==='locks')for(const d of [-1,1])stroke(ctx,x+d*w*.86,h-height*.29,x+d*w*1.04,h+height*1.35,hair,Math.max(.65,r*.17));
  if(look.hair==='twin-braids')for(const d of [-1,1]){
   stroke(ctx,x+d*w*.82,h-height*.48,x+d*w*1.13,h+height*1.38,hair,Math.max(.65,r*.18));
   dot(ctx,x+d*w*1.13,h+height*1.28,r*.07,'#bc905d');
  }
  if(look.hair==='crown-braid')for(let i=-2;i<=2;i++)dot(ctx,x+w*.39*i,h-height*(1.03-.095*Math.abs(i)),r*.12,hair);
  if(look.hair==='topknot'){
   dot(ctx,x-sign*w*.15,h-height*1.36,r*.14,hair);
   stroke(ctx,x-w*.30,h-height*1.20,x+w*.25,h-height*1.20,'#b8965a',Math.max(.65,r*.055));
  }
  if(look.hair==='shag')for(const d of [-1,1])stroke(ctx,x+d*w*.71,h-height*.72,x+d*w*1.12,h+height*.05,hair,Math.max(.65,r*.24));
  if(look.hair==='bob')for(const d of [-1,1])ellipse(ctx,x+d*w*.89,h-height*.12,w*.33,height*.79,hair);
  if(look.hair==='long-waves')for(const d of [-1,1]){
   ellipse(ctx,x+d*w*1.02,h+height*.72,w*.35,height*.91,hair);
   ellipse(ctx,x+d*w*.83,h+height*1.27,w*.31,height*.83,hair);
  }
 }
 if(!child&&ink.presentation==='male'&&look.beard&&look.beard!=='none'){
  const b=look.beard,front=x+Math.cos(facing)*w*.17;
  if(b==='mustache'||b==='goatee')stroke(ctx,front-w*.40,h+height*.46,front+w*.40,h+height*.46,hair,Math.max(.6,r*.09));
  if(b==='goatee')ellipse(ctx,front,h+height*.89,w*.28,height*.35,hair);
  if(['stubble','short','full','braided'].includes(b))ellipse(ctx,front,h+height*.83,w*(b==='stubble'?.58:.75),height*(b==='full'||b==='braided'?.63:.33),hair);
  if(b==='braided')ellipse(ctx,front,h+height*1.54,w*.25,height*.48,hair);
  if(b==='handlebar')for(const d of [-1,1])stroke(ctx,front,h+height*.50,front+d*w*.61,h+height*.26,hair,Math.max(.65,r*.10));
  if(b==='chinstrap'||b==='muttonchops'){
   for(const d of [-1,1])stroke(ctx,front+d*w*.73,h+height*(b==='chinstrap'?.43:.19),front+d*w*.56,h+height*.81,hair,Math.max(.65,r*(b==='chinstrap'?.10:.20)));
   if(b==='chinstrap')stroke(ctx,front-w*.55,h+height*.82,front+w*.55,h+height*.82,hair,Math.max(.65,r*.10));
  }
  if(b==='forked')for(const d of [-1,1])stroke(ctx,front+d*w*.30,h+height*.65,front+d*w*.42,h+height*1.49,hair,Math.max(.65,r*.22));
  if(b==='squared')shape(ctx,[[front-w*.65,h+height*.63],[front+w*.65,h+height*.63],[front+w*.52,h+height*1.48],[front-w*.52,h+height*1.48]],hair);
 }
 if(r>=4){
  const px=x+Math.cos(facing)*w*.25,py=h+Math.sin(facing)*height*.17;
  dot(ctx,px-w*.25,py,Math.max(.44,r*.069),ink.eyes??'#302923');dot(ctx,px+w*.25,py,Math.max(.44,r*.069),ink.eyes??'#302923');
 }
}
function drawClassicWork(ctx,work,x,y,r,shirt,skin,cargoOnly=false){
 const {aim,blend,bend,tool}=work,ux=Math.cos(aim),uy=Math.sin(aim),sx=-uy,sy=ux;
 const pos=(a,b,h)=>[x+(sx*a*2.4+ux*b*2.4)*r,y+(sy*a*1.70+uy*b*1.70+(.53-h)*1.60)*r];
 const line=(a,b,ink,width)=>stroke(ctx,...a,...b,ink,Math.max(.8,r*width));
 const hand=i=>{
  const side=i*2-1,[a,b,h]=work.hands[i];
  return pos(side*.235+(a-side*.235)*blend,b*blend,.425+(h-.425)*blend);
 };
 if(!cargoOnly)for(const i of [0,1]){
  const side=i*2-1,shoulder=pos(side*.215,.095*bend,.66-bend*.09),end=hand(i);
  const elbow=[(shoulder[0]+end[0])*.5+sx*r*side*.085,(shoulder[1]+end[1])*.5+sy*r*side*.080];
  line(shoulder,elbow,shirt,.265);line(elbow,end,shirt,.206);dot(ctx,...end,Math.max(.9,r*.121),skin);
 }
 if(tool){
  const at=hand(1),a=aim+work.sweep;
  const len={axe:1.1,pick:1.13,hammer:.80,knife:.48,shovel:1.0,sickle:.65}[tool];
  const tx=Math.cos(a),ty=Math.sin(a)*.75-work.rise*.92,sx=-Math.sin(a),sy=Math.cos(a)*.73;
  const end=[at[0]+tx*r*len,at[1]+ty*r*len];
  const endAt=(dx,dy)=>[end[0]+r*(tx*dx+sx*dy),end[1]+r*(ty*dx+sy*dy)];
  if(tool==='knife'||tool==='sickle'){
   line(at,endAt(-len*.64,0),'#815538',.11);
   line(endAt(-len*.64,0),end,'#d5e0da',.14);
   if(tool==='sickle')line(end,endAt(-.18,.25),'#d5e0da',.115);
  }else{
   line([at[0]-.2*r*tx,at[1]-.2*r*ty],end,'#8c6042',.12);
   if(tool==='axe')shape(ctx,[endAt(-.17,-.13),endAt(.14,-.25),endAt(.28,.09),endAt(-.13,.17)],'#c0ccd1');
   else if(tool==='pick'){line(endAt(-.10,-.34),end,'#9baeb4',.125);line(end,endAt(-.10,.31),'#d3e0db',.125);}
   else if(tool==='hammer')line(endAt(0,-.24),endAt(0,.26),'#aab9bb',.22);
   else ellipse(ctx,...end,Math.max(.8,r*.19),Math.max(.7,r*.14),'#b8c5c0');
  }
  if(work.contact>.42){
   const ink=tool==='axe'?'#e2c186':tool==='hammer'?'#d6b38a':tool==='sickle'?'#b7b069':'#ad9c80';
   for(const d of [-1,1])dot(ctx,...endAt(.21+d*.15,.34*d),Math.max(.7,r*.075),ink);
  }
 }
 if(work.extraCare)drawClassicWork(ctx,{...work,...work.extraCare,extraCare:null,tool:null,container:null},x,y,r,shirt,skin,true);
 if(!work.cargo||!work.bundle||work.weight<.035)return;
 const [a,b,h]=work.bundle,[bx,by]=pos(a*blend,b*blend,.425+(h-.425)*blend);
 const [ink,trim]=workCargoInk[work.cargo],v=r*Math.max(.36,work.weight);
 if(work.care==='furn_bowl'){
  ellipse(ctx,bx,by+v*.07,v*.40,v*.22,'#965d34');
  ellipse(ctx,bx,by-v*.05,v*.43,v*.13,'#d6a268');
  ellipse(ctx,bx,by-v*.04,v*.26,v*.07,'#6b4c36');
 }else if(work.care==='shears'){
  line([bx-v*.40,by-v*.14],[bx+v*.37,by+v*.14],'#b0bac1',.11);
  line([bx-v*.40,by+v*.16],[bx+v*.38,by-v*.12],'#d2d9dc',.11);
  for(const y of [-1,1])dot(ctx,bx-v*.36,by+y*v*.14,Math.max(.6,v*.095),'#755340');
 }else if(work.care==='rag'){
  shape(ctx,[[bx-v*.31,by-v*.11],[bx+v*.30,by-v*.16],[bx+v*.39,by+v*.07],[bx-v*.23,by+v*.21]],'#e8dbc0');
  line([bx-v*.16,by+v*.04],[bx+v*.24,by-v*.014],'#ae9e7f',.075);
 }else if(work.care==='grain'){
  for(const d of [-1,0,1])line([bx+d*v*.10-v*.17,by+v*.20],[bx+d*v*.11+v*.16,by-v*.28],d===0?'#e9c778':'#bd9554',.085);
 }else if(work.care==='compost'){
  ellipse(ctx,bx,by,Math.max(.8,v*.35),Math.max(.55,v*.22),'#614930');
  dot(ctx,bx+v*.11,by-v*.08,Math.max(.5,v*.10),'#ac7f53');
 }else if(work.care==='blackberry'||work.care==='huckleberry'||work.care==='salmonberry'||work.care==='serviceberry'){
  const berry=work.care==='salmonberry'?'#c96e45':work.care==='blackberry'?'#544568':work.care==='huckleberry'?'#788ac2':'#a15098';
  ellipse(ctx,bx,by,Math.max(.8,v*.32),Math.max(.55,v*.19),'#66874e');
  for(const i of [-1,0,1])dot(ctx,bx+i*v*.173,by-v*.07*Math.abs(i),Math.max(.65,v*.10),berry);
 }else if(work.cargo==='wood'){
  const stack=workLogStack(work.logQty);
  for(const [depth,height] of stack){
   const t=b*blend+depth*blend,up=.425+(h-.425+height)*blend;
   const left=pos(a*blend-.215,t,up),right=pos(a*blend+.215,t,up);
   const front=left[1]>right[1]?left:right;
   line(left,right,ink,.20);
   line([left[0],left[1]-v*.077],[right[0],right[1]-v*.077],'#a2714e',.055);
   dot(ctx,...front,Math.max(.7,v*.095),trim);
  }
 }else if(work.cargo==='planks'){
  for(const i of [-1,0,1]){
   const y=by+i*v*.15;
   line([bx-v*.38,y-v*.09],[bx+v*.39,y+v*.13],ink,.15);
   dot(ctx,bx+v*.38,y+v*.13,Math.max(.7,v*.07),trim);
  }
 }else if(work.cargo==='water'||work.cargo==='dirtBucket'){
  if(work.container===(work.cargo==='water'?'bucket':'dirtBucket')){
   shape(ctx,[[bx-v*.29,by-v*.21],[bx+v*.29,by-v*.21],[bx+v*.21,by+v*.28],[bx-v*.21,by+v*.28]],ink);
   ellipse(ctx,bx,by-v*.20,Math.max(.8,v*.30),Math.max(.55,v*.13),trim);
  }else{
   ellipse(ctx,bx,by,Math.max(.72,v*.16),Math.max(.40,v*.084),ink);
   dot(ctx,bx+v*.05,by-v*.033,Math.max(.48,v*.039),trim);
  }
  if(work.contact>.30)for(const d of [-1,1])dot(ctx,bx+d*v*.44,by-d*v*.35,Math.max(.72,v*.074),trim);
 }else if(work.cargo==='stone'){
  shape(ctx,[[bx-v*.44,by+v*.17],[bx-v*.35,by-v*.13],[bx-v*.04,by-v*.28],[bx+v*.25,by-v*.04],[bx+v*.33,by+v*.18]],ink);
  ellipse(ctx,bx+v*.15,by-v*.09,Math.max(.7,v*.20),Math.max(.6,v*.13),trim);
 }else if(work.cargo==='fiber'){
  for(let i=-2;i<=2;i++)line([bx+i*v*.12-v*.09,by+v*.24],[bx+i*v*.14+v*.09,by-v*.28],i%2?ink:trim,.08);
  line([bx-v*.31,by],[bx+v*.34,by-v*.05],'#856047',.09);
 }else if(work.cargo==='forage'){
  ellipse(ctx,bx,by,Math.max(.85,v*.33),Math.max(.66,v*.23),ink);
  for(const i of [-1,0,1])dot(ctx,bx+i*v*.155,by-Math.abs(i)*v*.072,Math.max(.71,v*.102),i===0?'#cfa060':trim);
 }else{
  ellipse(ctx,bx,by,Math.max(.86,v*.35),Math.max(.66,v*.24),ink);
  line([bx-v*.17,by-v*.08],[bx+v*.12,by-v*.14],trim,.085);
 }
}
function drawClassicIceBlock(ctx,x,y,r){
 ellipse(ctx,x,y+r*.26,r*.87,r*.31,'#34546865');
 const top=Array.from({length:6},(_,i)=>{
  const a=Math.PI/6+i*Math.PI/3;
  return [x+Math.cos(a)*r,y+Math.sin(a)*r*.60-r*.29];
 });
 for(let i=0;i<6;i++){
  const a=top[i],b=top[(i+1)%6];if((a[1]+b[1])*.5<y-r*.34)continue;
  shape(ctx,[a,b,[b[0],b[1]+r*.49],[a[0],a[1]+r*.49]],i%2?'#5797b2':'#77aec2');
 }
 shape(ctx,top,'#c8eaf2');
 stroke(ctx,x-r*.43,y-r*.44,x+r*.32,y-r*.53,'#eefcfd',Math.max(.6,r*.095));
}
// Paint real equipment geometry at Classic's sprite scale. Draw depth
// within each equipped object so that books, straps and blade rims stay legible.
function drawClassicGear(ctx,kind,x,y,z,forward,side,ahead,height,options={}){
 if(!kind)return;
 const ux=Math.cos(forward),uy=Math.sin(forward);
 const right=[-uy,ux,0],faces=[];
 const origin=[ux*ahead-uy*side,uy*ahead+ux*side,height];
 addEquipmentModel({tri(a,b,c,ink){faces.push([[a,b,c],a[1]+b[1]+c[1]+.26*(a[2]+b[2]+c[2]),ink]);}},kind,{
  origin,yaw:forward,right,detail:z>=26,...options
 });
 faces.sort((a,b)=>a[1]-b[1]);
 for(const [points,,ink] of faces)shape(ctx,points.map(([a,b,h])=>[x+a*z,y+(b*.64-h*.47+.183)*z]),ink);
}
export function drawClassicActor(ctx,o,x,y,z,color,combatTime,seed=0){
 if(o.subclassBodyScale===.65&&o.subclassBodyScaleUntil>combatTime&&o.hp>0){ctx.save();ctx.translate(x,y);ctx.scale(.65,.65);drawClassicActor(ctx,{...o,subclassBodyScale:1},0,0,z,color,combatTime,seed);ctx.restore();return;}
 if(o.subclassGlassShellUntil>combatTime&&o.subclassGlassShellHP>0&&o.hp>0&&!o.dead){ctx.save();ctx.globalAlpha=.45;ctx.strokeStyle='#c5f5ff';ctx.lineWidth=Math.max(.6,z*.03);ctx.beginPath();for(let i=0;i<=6;i++){const a=i*Math.PI/3,px=x+Math.cos(a)*z*.44,py=y-z*.54+Math.sin(a)*z*.65;if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);}ctx.stroke();ctx.restore();}
 if(o.wickHexUntil>combatTime&&o.hp>0&&!o.dead){
  const a=combatTime*5,x0=x+Math.cos(a)*z*.31,y0=y-z*.32+Math.sin(a)*z*.15;
  dot(ctx,x0,y0,Math.max(1,z*.07),'#46dcd3');dot(ctx,x0,y0-z*.055,Math.max(.5,z*.035),'#e1ffff');
 }
 if(o.hp>0&&!o.dead&&!o.rescue&&!o.rest&&(o.elementalStatuses?.prone?.until>combatTime||o.subclassSwimPose)&&!wildType(o)){
  const a=Math.atan2(o.aimY??0,o.aimX??1),copy={...o,subclassSwimPose:false,elementalStatuses:{...o.elementalStatuses,prone:null},aimX:0,aimY:-1,stride:o.subclassSwimPose?o.stride:0,seatPose:null,wickHexUntil:0};
  if(copy.combatCue)copy.combatCue={...copy.combatCue,x:0,y:-1};
  if(copy.presentation?.cue)copy.presentation={...copy.presentation,cue:{...copy.presentation.cue,x:0,y:-1}};
  ctx.save();ctx.translate(x,y);ctx.rotate(a+Math.PI/2);drawClassicActor(ctx,copy,0,0,z,color,combatTime,seed);ctx.restore();return;
 }
 z*=foundationBodyScale(o);
 if(o.child)z*=.66;
 if(o.sneaking||o.sneakUntil>combatTime)z*=.80;
 const beast=wildType(o);
 if(beast){
  const a=Math.atan2(o.aimY??0,o.aimX??1),r=z*.29*(beast.shape==='ooze'?oozeMass(o):1);
  const tone=beast.shape==='ooze'?oozeTint(beast.color,o):beast.color;
  ctx.save();ctx.translate(x,y);ctx.rotate(a);
  const size=beast.shape==='stinger'||beast.shape==='shell'?1.23:1;
  const stride=Math.sin(o.gait??0)*(o.stride??0)*r*.19;
  const cue=o.presentation?o.presentation.cue:o.combatCue,clock=attackAnimationClock(cue,o.presentation?.time??combatTime);
  const work=o.workPose?.cargo==='meat'&&sampleActorWork(o,combatTime),feed=work?.kind==='forage'?work.bend/.36:0;
  const combo=meleeComboPose(cue,clock);
  const leap=cue&&clock>=cue.impact&&clock<(cue.contactEnd??0)?r*.24*(combo?Math.sin(Math.PI*combo.cut):1):0;
  ellipse(ctx,0,0,r*1.35*size,r*.77,'#13212288');
  if(beast.shape==='spider'||beast.shape==='shell'){
   for(const side of [-1,1])for(let i=0;i<(beast.shape==='spider'?4:3);i++){
    const u=(i-1.4)*r*.43;
    stroke(ctx,u,side*r*.22,u+stride*(i%2?1:-1),side*r*.98,beast.color,Math.max(.7,r*.18));
   }
  }else if(beast.shape!=='ooze'){
   for(const side of [-1,1])for(const fore of [-.54,.22])dot(ctx,(fore*r)+side*stride,side*r*.50,r*.19,beast.accent);
  }
  ellipse(ctx,-r*.16,0,r*.89*size,r*.59*size,tone);
  ellipse(ctx,r*(.67+.24*feed)+leap,0,r*(.38-.08*feed),r*(.38-.10*feed),beast.shape==='ooze'?tone:beast.accent);
  if(beast.shape==='stinger'||beast.shape==='raptor')stroke(ctx,-r*.65,0,-r*1.35,-r*.33,beast.accent,r*.18);
  ctx.restore();return;
 }
 const {look,visual:ink}=!o.creature&&!o.dead?humanVisual(o,seed):{};
 const morphology=o.creature?hostileBodyArt(o):null,regalia=chieftainArt(o);
 if(ink)z*=ink.height;else if(morphology)z*=morphology.height;
 const r=z*.29,d=o.face??1,weapon=o.role>=2?null:o.weapon??o.watch?.issued??(o.creature&&!regalia&&!o.earnedKit&&Number.isFinite(combatTime)?(o.tier===1?'axe':o.tier===2?'bow':'wand'):null);
 const guarded=o.guardHeld||(o.guardUntil??0)>combatTime;
 const cue=o.presentation?o.presentation.cue:o.combatCue,workClock=o.presentation?.time??combatTime;
 combatTime=attackAnimationClock(cue,workClock);
 const animated=cue&&combatTime>=cue.start-.03&&combatTime<cue.end,kick=kickMotion(cue,combatTime);
 const work=!animated&&!guarded?sampleActorWork(o,workClock):null;
 const forward=work?.aim??(kick?Math.atan2(cue.y,cue.x):Math.atan2(o.aimY??0,o.aimX??d));
 const kit=actorEquipment(o,workClock),fx=Math.cos(forward),fy=Math.sin(forward);
 const wear=(item,a,b,h,opt={})=>drawClassicGear(ctx,item,x,y,z,forward,a,b,h,opt);
 if(o.ribbonUntil>workClock)wear('classBlackRibbon',-.18,.16,.63,{axis:[-.19*fy,.19*fx,-1],scale:.9});
 if((o.wardHP??0)>0){
  dot(ctx,x,y,z*.57,'#8574c72a');
  ctx.strokeStyle='#a997f6';ctx.lineWidth=Math.max(1,z*.045);ctx.beginPath();ctx.arc(x,y,z*.57,0,Math.PI*2);ctx.stroke();
 }
 ellipse(ctx,x,y+r*.48,r*1.15,r*.55,'#13212288');
 if(o.rescue||o.subclassRopePassenger){
  const carried=o.subclassRopePassenger||o.rescue?.state==='carried',resting=o.rescue?.state==='resting';
  const lift=carried?z*.48:0,palette=resting?'#527d69':o.rescue?.state==='downed'?'#a26359':'#b58f5e';
  if(carried)ellipse(ctx,x,y,r*1.25,r*.36,'#23211d55');
  ellipse(ctx,x,y-lift,r*1.22,r*.51,palette);
  dot(ctx,x-d*r*.85,y-lift,r*.32,ink?.skin??'#cda37b');
  return;
 }
 if(o.hp<=0){ellipse(ctx,x,y,r*1.2,r*.55,'#723b39');return;}
 if(o.rest?.settled){ellipse(ctx,x,y,r*1.15,r*.53,'#866f65');dot(ctx,x-d*r*.86,y,r*.30,ink?.skin??'#cda37b');return;}
 const sitting=!animated&&!guarded&&!work&&o.seatPose>0;
 if(sitting){
  ellipse(ctx,x,y,r*.89,r*.52,color);
  for(const side of [-1,1]){
   const a=x-fy*side*r*.36,b=y+fx*side*r*.29;
   stroke(ctx,a,b,a+fx*r*.83,b+fy*r*.63,'#343039',r*.33);
  }
  dot(ctx,x-fx*r*.10,y-fy*r*.12-r*.22,r*.48,ink?.skin??'#cda37b');
  return;
 }
 const phase=(o.gait??0)*HUMANOID_GAIT_RATE,span=(o.stride??0)*r*.33*HUMANOID_VISUAL_REACH,shoulder=ink?.shoulder??1,waist=ink?.waist??1;
 for(const side of [-1,1]){
  const cycle=phase+(side>0?Math.PI:0),swing=Math.sin(cycle)*span;
  if(kick&&side<0){stroke(ctx,x+side*r*.37*waist,y+r*.28,x+side*r*.54*waist+fx*r*1.35*kick.extend,y+r*.74+fy*r*1.15*kick.extend-r*.65*kick.lift,'#1e2630',r*.29);continue;}
  const dx=(o.gaitX??fx)*swing,dy=(o.gaitY??fy)*swing*.66,raise=Math.max(0,Math.cos(cycle))*span*.22;
  stroke(ctx,x+side*r*.37*waist,y+r*.28,x+side*r*.54*waist+dx,y+r*.74+dy-raise,'#1e2630',r*.29);
 }
 const bend=work?.bend??0,leanX=Math.cos(forward)*bend*r*.45,leanY=Math.sin(forward)*bend*r*.25+bend*r*.43;
 if(kit.pack)wear(kit.pack,0,-.25,.825,{scale:.95});
 if(kit.back)wear(kit.back,0,kit.pack?-.382:-.240,.571,{axis:[-fy*.40,fx*.40,.78],short:true,scale:.84});
 if(kit.hip)wear(kit.hip,-.291,-.060,.447,{axis:[fy*.31,-fx*.31,-.90],short:true,scale:.66});
 for(const [k,row] of Object.entries(kit.wornCargo??{})){
  const back=k==='back',n=row.item==='wood'?Math.min(3,row.qty??1):1;
  for(let i=0;i<n;i++)wear(row.item,(back?0:-.291)+(i-(n-1)/2)*.077,back?(kit.pack?-.385:-.262):-.040,back?.59:.45,
   {axis:back?[-fy*.40,fx*.40,.80]:[fy*.31,-fx*.31,-.90],short:!back,scale:back?.86:.65});
 }
 for(let i=0;i<kit.holstered.length;i++)if(!workUsesEquipment(work,kit.holstered[i]))wear(kit.holstered[i],i===0&&!kit.hip&&!kit.body?-.25:.275+i*.043,-.071-i*.022,.373,
  {axis:[fx*.33,fy*.33,-1],short:true,scale:.50});
 const shirt=o.mudArmorUntil>workClock?'#876a43':regalia?.cloth??(o.armor==='armor'?'#98abb1':o.armor==='robes'?'#584b8e':ink&&o.armor==='leathers'?'#84573c':morphology?.body??color);
 drawClassicChief(ctx,regalia,x,y,r,{back:true,leanX,leanY,body:morphology});
 shape(ctx,[[x-r*.65*shoulder+leanX,y-r*.21+leanY*.55],[x+r*.65*shoulder+leanX,y-r*.21+leanY*.55],[x+r*.49*waist,y+r*.47],[x-r*.49*waist,y+r*.47]],shirt);
 if((o.armor==='armor'||o.armor==='robes')&&o.factionColor)stroke(ctx,x-r*.27,y-r*.09,x+r*.28,y+r*.33,o.factionColor,Math.max(1,r*.24));
 if(ink){
  if(o.subclassHarnessPlateUntil>workClock)for(let i=0;i<4;i++)stroke(ctx,x-r*.30,y-r*.18+i*r*.12,x+r*.30,y-r*.18+i*r*.12,'#e6d7af',Math.max(1,r*.066));
 if(o.armor==='leathers')stroke(ctx,x-r*.32*shoulder,y-r*.14,x+r*.31*waist,y+r*.27,'#c49361',Math.max(.65,r*.14));
  if(o.armor==='armor')for(const side of [-1,1])ellipse(ctx,x+side*r*.59*shoulder,y-r*.09,r*.22,r*.19,'#bbc5c6');
  if(o.armor==='robes')shape(ctx,[[x-r*.44*waist,y+r*.16],[x+r*.44*waist,y+r*.16],[x+r*.53*waist,y+r*.65],[x-r*.53*waist,y+r*.65]],'#655187');
  classicHumanFace(ctx,look,ink,o.armor,x+leanX,y+leanY,r,forward,o.child);
 }else{
  dot(ctx,x+leanX,y+leanY-r*.62,r*.41,regalia?.skin??morphology?.skin??'#d4ae84');
  ellipse(ctx,x+leanX,y+leanY-r*.76,r*.39,r*.19,o.armor==='armor'?'#9cafb4':'#3c2824');
 }
 if(o.subclassMudSealUntil>workClock)ellipse(ctx,x+leanX+fx*r*.18,y+leanY-r*.49+fy*r*.12,r*.22,r*.13,'#725335');
 drawClassicChief(ctx,regalia,x,y,r,{leanX,leanY,body:morphology});
 if(kit.body)wear(kit.body,-.228,.012,.487,{scale:.78});
 if(kit.beltLight){
  // Classic's torso is a screen-space trapezoid. Attach directly to its
  // waist edge (the very same radius used to draw the shirt above), not
  // a world-relative offset that rotates away from the sprite.
  const scale=z*.67,px=x+r*.49*waist,py=y+r*.42;
  stroke(ctx,px-.012*z,py,px+.032*z,py,'#634a32',Math.max(.7,z*.026));
  drawClassicGear(ctx,kit.beltLight,px+.032*z,py-.183*scale,scale,forward,0,0,0,{axis:[-.18*fy,.18*fx,1],scale:1,lit:kit.lit});
 }
 if(kit.off==='woodShield')wear(kit.off,guarded?-.17:-.285,guarded?.31:.065,.493,{right:[fy,-fx,0],scale:.84});
 else if(kit.off&&(work||kit.weaponSide!=='off'))wear(kit.off,-.278,.106,.491,{axis:[fx*.18,fy*.18,1],scale:.85,lit:kit.lit});
 const carriedIce=o.carryIce?.hand??o.iceCarryPose;
 if(carriedIce){
  const side=carriedIce==='off'?-1:1,forwardX=Math.cos(forward),forwardY=Math.sin(forward);
  drawClassicIceBlock(ctx,x+r*(forwardX*.48-forwardY*side*.89),y+r*(forwardY*.42+forwardX*side*.52),Math.max(2.4,r*.63));
 }
 if(work){
  if(kit.main&&!workUsesEquipment(work,kit.main)){
   if(o.role>=2&&work.hands?.[1])wear(kit.main,...work.hands[1],{axis:[fx*.18,fy*.18,1],lit:kit.lit,scale:.86});
   else if(o.packPose?.hand&&!work.bundle&&!work.tool)wear(kit.main,.250,.073,.460,{scale:.86});
   else{
    const long=['quarterstaff','spellstaff','bow','crossbow','pick','shovel','shepherdCrook'].includes(kit.main);
    wear(kit.main,.265,long?kit.pack?-.411:-.250:-.10,.480,{axis:[-fy*.37,fx*.37,long?.85:-.92],scale:long?.70:.58,short:true});
   }
  }
  drawClassicWork(ctx,work,x,y,r,shirt,ink?.skin??'#bfb07d');return;
 }
 const side=animated&&cue.propItem?(kit.off===cue.propItem&&kit.main!==cue.propItem?-1:1):kit.weaponSide==='off'?-1:1;
 const held=(side<0?kit.off:kit.main)??weapon,heated=side<0?kit.heatOff:kit.heatMain,oiled=side<0?kit.oilOff:kit.oilMain;
 if(side<0&&kit.main)wear(kit.main,.276,.091,.491,{axis:[fx*.18,fy*.18,1],scale:.85});
 if(animated&&cue.kick){wear(held,side*.25,.02,.43,{axis:[fx*.13,fy*.13,1],scale:.83,heated,oiled,heatClock:combatTime});return;}
 if(animated&&cue.kind==='melee'){
  const aim=meleeVisualHeading(o,cue,combatTime),end=cue.contactEnd??cue.impact+.125,combo=meleeComboPose(cue,combatTime);
  const stretch=(now,a,b)=>Math.max(0,Math.min(1,(now-a)/Math.max(.001,b-a)));
  const prepared=stretch(combatTime,cue.start,cue.impact),cut=stretch(combatTime,cue.impact,end),recovered=stretch(combatTime,end,cue.end);
  const phase=combo?.phase??(combatTime<cue.impact?-.32-.73*prepared:combatTime<=end?-1.05+2.10*cut:1.05-.70*recovered);
  const h=aim+phase,ux=Math.cos(h),uy=Math.sin(h);
  const delta=h-forward;
  const propActive=cue.propItem===held&&combatTime>=cue.impact&&combatTime<=end;
  const a=side*Math.sin(delta)*.20,b=Math.cos(delta)*.26;
  const dx=ux*cue.propReach-(fx*b-fy*a),dy=uy*cue.propReach-(fy*b+fx*a);
  wear(held,a,b,.54,{axis:propActive?[dx,dy,0]:[ux,uy,.38-.43*cut],right:[-uy,ux,0],scale:.83,propReach:propActive?Math.hypot(dx,dy)/.83:0,heated,oiled,heatClock:combatTime});
  if(combatTime>=cue.impact&&combatTime<=end){
   ctx.strokeStyle='#fff1c5b0';ctx.lineWidth=Math.max(1,z*.033);ctx.beginPath();
   if(combo){const from=aim+combo.from;ctx.arc(x,y,z*(cue.range??1.5),Math.min(from,h),Math.max(from,h));}
   else ctx.arc(x,y,z*Math.min(cue.range??1.5,1.35),aim-1.05,Math.max(aim-1.04,h));
   ctx.stroke();
  }
  return;
 }
 if(animated||guarded){
  const ax=x+fx*r*1.45,ay=y+fy*r*1.45;
  const casting=animated&&['magic','heal','shield'].includes(cue.kind);
  wear(held,side*.171,.245,.53,{axis:['book','parchmentRoll','spellScroll'].includes(held)&&casting||held==='crossbow'?[fx,fy,.35]:[fx*.46,fy*.46,1],scale:.88,opened:['book','parchmentRoll','spellScroll'].includes(held)&&casting,heated,oiled,heatClock:combatTime});
  if(casting)dot(ctx,ax,ay,r*(.19+.20*Math.max(0,1-Math.abs(combatTime-cue.impact)*4)),cue.kind==='heal'?'#9ee9ae':cue.kind==='shield'?'#ba9bee':'#ff9d4f');
  if(guarded&&!held){
   const px=x+r*.8*fx,py=y+r*.8*fy;
   stroke(ctx,px-r*.72*fy,py+r*.72*fx,px+r*.72*fy,py-r*.72*fx,'#9ab4bf',r*.26);
  }
  return;
 }
 wear(held,side*.275,.052,.482,{
  axis:held==='crossbow'?[fx,fy,.27]:[fx*.24,fy*.24,1],scale:o.packPose?.hand?.90:.87,heated,oiled,heatClock:combatTime
 });
}
function drawFallingTree(ctx,node,x,y,z,plants,snow,time,variation,climate){
 const pose=treeFallPose(node,time,variation);
 if(!pose||!pose.opacity)return;
 z*=resourceVisualScale(node);
 const sp=Math.sin(pose.angle),cs=Math.cos(pose.angle),{x:dx,y:dy,opacity}=pose;
 const pivotY=y-z*.09;
 const sx=1-sp+Math.abs(dy)*sp,sy=sp*(dy>=0?-dx:dx);
 const style=resourceDesignStyle(variation);
 const pt=(u,h)=>[x+(dx*h*style.height*sp+u*sx*style.width)*z,pivotY+((dy*sp*.76-cs)*h*style.height+u*sy*style.width)*z];
 if(z>=14&&typeof ctx.transform==='function'){
  ctx.save();ctx.globalAlpha=opacity;ctx.transform(sx,sy,-dx*sp,cs-dy*sp*.76,x,pivotY);
  const painted=drawResourceSprite(ctx,node.kind==='deadStump'?'deadTree':'tree',0,0,z,variation,climate,REALM_FLORA[node.species]);ctx.restore();
  if(painted)return;
 }
 ctx.save();ctx.globalAlpha=opacity;
 const [a,b]=pt(0,0),[c,d]=pt(0,.53);
 stroke(ctx,a,b,c,d,'#71513a',z*.095);
 if(node.kind==='deadStump'){
  stroke(ctx,c,d,...pt(.10,1.1),'#958c7b',Math.max(1,z*.061));
  for(let j=0;j<4;j++)stroke(ctx,...pt(0,.36+j*.12),...pt((j%2?1:-1)*.23,.54+j*.14),'#9c9384',Math.max(1,z*.03));
  ctx.restore();return;
 }
 shape(ctx,[pt(-.36,.21),pt(0,1.12),pt(.36,.21)],plants[0]);
 shape(ctx,[pt(-.27,.42),pt(-.015,1.09),pt(.18,.39)],plants[1]);
 if(snow>.18)shape(ctx,[pt(-.15,.69),pt(0,1.08),pt(.13,.65)],'rgba(237,248,250,'+snow*.88+')');
 ctx.restore();
}
function nodeDraw(ctx,n,x,y,z,t,plants,snow,plant=null,hasFruit=true,deposit=null,variation=.5){
 const style=resourceDesignStyle(resourceBaseDesign(n,hasFruit)?.5:variation);
 if(typeof ctx.transform!=='function'||!n||n==='grass'||resourceBaseDesign(n,hasFruit)){
  nodeDrawArt(ctx,n,x,y,z,t,plants,snow,plant,hasFruit,deposit,style,variation);return;
 }
 // Only the rendered silhouette changes; the roots and interaction anchor
 // stay in place. This also allows the pick probe to replay the same art.
 ctx.save();ctx.transform(style.width,0,-style.lean*.58,style.height,x*(1-style.width)+y*style.lean*.58,y*(1-style.height));
 nodeDrawArt(ctx,n,x,y,z,t,plants,snow,plant,hasFruit,deposit,style,variation);
 ctx.restore();
}
function nodeDrawArt(ctx,n,x,y,z,t,plants,snow,plant,hasFruit,deposit,style,variation){
 if(n==='tree'){
  z*=plant?.scale??1;
  ellipse(ctx,x,y+z*.14,z*.29,z*.15,'#16251f88');
  stroke(ctx,x,y+z*.2,x,y-z*.18,plant?.bark??(plant?.shape==='narrow'?'#b3a68a':'#71513a'),z*.095);
  if(plant&&plant.shape!=='cone'){
   const narrow=plant.shape==='narrow',droop=plant.shape==='droop';
   ellipse(ctx,x,y-z*.30,z*(narrow?.18:.34),z*(narrow?.42:.28),plants[0]);
   ellipse(ctx,x-z*(narrow?.04:.11),y-z*.38,z*(narrow?.12:.23),z*(narrow?.31:.21),plants[1]);
   if(droop){ellipse(ctx,x-z*.26,y-z*.11,z*.14,z*.29,plants[0]);ellipse(ctx,x+z*.24,y-z*.10,z*.13,z*.31,plants[0]);}
   if(snow>.25)ellipse(ctx,x-z*.05,y-z*(narrow?.61:.48),z*(narrow?.10:.18),z*.08,'rgba(237,248,250,'+snow*.74+')');
   return;
  }
  shape(ctx,[[x-z*.36,y+z*.05],[x,y-z*.62],[x+z*.36,y+z*.05]],plants[0]);
  shape(ctx,[[x-z*.27,y-z*.10],[x-z*.015,y-z*.60],[x+z*.18,y-z*.16]],plants[1]);
  if(snow>.18)shape(ctx,[[x-z*.15,y-z*.31],[x,y-z*.59],[x+z*.13,y-z*.27]],'rgba(237,248,250,'+snow*.88+')');
 }else if(n==='grass'){
  const base=plants[0],tip=plants[1];
  for(let j=0;j<style.blade;j++){
   const f=j/(style.blade-1)*2-1,dx=f*.22*style.spread,h=(.26+.075*(j%3)-Math.abs(f)*.065)*style.height;
   const i=x+dx*z*.28;stroke(ctx,i,y+z*.035,i+dx*z*.64,y-z*h,base,Math.max(1,z*.038));
   if(z>17)stroke(ctx,i+dx*z*.28,y-z*h*.45,i+dx*z*.64,y-z*h,tip,Math.max(1,z*.022));
  }
 }else if(n==='bush'){
  if(plant?.form==='grain'){
   const count=hasFruit?Math.min(style.blade,6):4;
   for(let i=0;i<count;i++){
    const xx=x+(i/(count-1)-.5)*z*.45,yy=y-z*(.19+i%3*.075);
    stroke(ctx,x+(xx-x)*.38,y+z*.05,xx,yy,'#83924b',Math.max(1,z*.026));
    if(hasFruit)ellipse(ctx,xx,yy,z*.038,z*.068,plant.berry);
   }
   return;
  }
  for(const [dx,dy,r] of [[-.17,.04,.19],[.12,.07,.20],[0,-.09,.21]])dot(ctx,x+dx*z,y+dy*z,r*z,plants[2]);
  if(hasFruit)for(const [dx,dy] of [[-.12,.10],[.11,-.06],[.23,.07]])dot(ctx,x+dx*z,y+dy*z,.047*z,plant?.berry??plants[3]);
 }else if(n==='stone')shape(ctx,[[x-z*.27,y+z*.14],[x-z*.17,y-z*.12],[x+z*.10,y-z*.18],[x+z*.25,y+z*.10]],'#a1a39c');
 else if(n==='spring'){ellipse(ctx,x,y,z*.35,z*.23,'#224a58');ellipse(ctx,x,y-z*.015,z*.28,z*.18,'#73b1bf');}
 else if(n==='stump')ellipse(ctx,x,y,z*.19,z*.135,'#c99764');
 else if(n==='deadStump'){
  ellipse(ctx,x,y,z*.22,z*.14,'#554c44');
  ellipse(ctx,x,y-z*.09,z*.17,z*.09,'#998577');
  stroke(ctx,x-z*.11,y-z*.09,x+z*.12,y-z*.12,'#5e5449',Math.max(1,z*.023));
 }else if(n==='deadTree'){
  const tip=y-z*.98*style.height,lean=z*style.lean*.52;
  stroke(ctx,x,y,x+lean,tip,'#827669',Math.max(1.4,z*.095));
  for(let i=0;i<4;i++){
   const j=i%2?1:-1,f=.33+i*.13,by=y+(tip-y)*f;
   stroke(ctx,x+f*lean,by,x+f*lean+j*z*.24,by-z*.24,'#918371',Math.max(1,z*.043));
  }
 }else if(n==='fallenTree'){
  const a=variation*Math.PI*2,dx=Math.cos(a)*z*.66,dy=Math.sin(a)*z*.36;
  stroke(ctx,x-dx*.8,y-dy*.8,x+dx,y+dy,'#756d60',Math.max(2,z*.17));
  stroke(ctx,x-dx*.74,y-dy*.72-z*.05,x+dx,y+dy-z*.05,'#938573',Math.max(1,z*.058));
  ellipse(ctx,x+dx,y+dy,z*.06,z*.065,'#ad9873');
  stroke(ctx,x+dx*.16,y+dy*.16,x+dx*.33-dy*.30,y+dy*.33+dx*.24,'#8b7c66',Math.max(1,z*.05));
 }
 else if(n==='sapling'){stroke(ctx,x,y+z*.15,x,y-z*.19,'#745539',z*.06);dot(ctx,x,y-z*.17,z*.14,'#8abb63');}
}
function classicResourceInk(c){
 const snow=Math.round(c.snowCover*14)/14,b=Math.round(c.blend*16)/16;
 const plants=leafColors[c.index].map((v,i)=>seasonColor(v,leafColors[c.blendTo][i],b));
 return {snow,plants};
}
function paintClassicResource(ctx,s,node,u,v,x,y,cam,c,ink){
 const {snow,plants}=ink,n=node.kind,z=cam.scale;
 if(n==='grass'){
  const variation=resourceDesignSeed(node),habitat=grassHabitat(s,u,v,terrain(s,u,v)),
   size=z*resourceVisualScale(node)*grassUniformScale(node.axes);
  if(classicRichArt(z,cam.mist?.mode==='low')&&drawResourceSprite(ctx,'grass',x,y,size,variation,c,null,true,null,null,habitat))return;
  paintFoliageFlat(ctx,grassModel(variation,habitat),x,y,size,variation,c,0);return;
 }
 const art=(kind,size,hasFruit,deposit,stage)=>{
  const plant=REALM_FLORA[node.species],variation=resourceDesignSeed(node,stage);
  if(classicRichArt(z,cam.mist?.mode==='low')&&drawResourceSprite(ctx,kind,x,y,size,variation,c,plant,hasFruit,deposit))return;
  nodeDraw(ctx,kind==='drySpring'?'stone':kind,x,y,size,terrain(s,u,v),plants,snow,plant,hasFruit,deposit,variation);
 };
 const growing=(n==='stump'||n==='sapling')&&node.growth>0;
 if(n!=='sapling'||node.growth==null)art(n==='spring'&&s.directed&&!waterAt(s,u,v)?'drySpring':n,z*resourceVisualScale(node),n!=='bush'||node.food>0,node.deposit);
 if(growing)art('tree',z*resourceVisualScale(node)*(.055+.945*node.growth),true,null,'growth');

}
// The 208 px sprite baseline at 71 pixels per world unit, times the
// largest (1.62) node scale, can place canopy pixels 4.75 tiles north.
export const CLASSIC_RESOURCE_REACH=4.8,CLASSIC_RESOURCE_ROWS=5;
export function classicResourceContact(s,target,pt,cam,doc){
 if(cam.scale<8||!Number.isFinite(pt.px+pt.py))return false;
 const node=resourceForInstance(s,target.id);
 if(!node)return false;
 const u=Math.floor(target.x),v=Math.floor(target.y);
 const x=cam.w/2+(target.x-cam.x)*cam.scale,y=cam.h/2+(target.y-cam.y)*cam.scale;
 // Bound the expensive silhouettes to the possible roots along the pointer.
 if(Math.abs(x-pt.px)>cam.scale*2||pt.py-y>cam.scale||y-pt.py>cam.scale*CLASSIC_RESOURCE_REACH)return false;
 const c=realmClimate(s),trace=createFlatContact(pt.px,pt.py,doc);
 paintClassicResource(trace,s,node,u,v,x,y,cam,c,classicResourceInk(c));
 return trace.hit();
}
function building(ctx,b,x,y,z,spec=null){
 const r=z*b.radius;
 if(!b.hp){shape(ctx,[[x-r*.7,y],[x-r*.3,y-r*.38],[x+r*.65,y-r*.1],[x+r*.52,y+r*.3]],'#666461');return;}
 if(b.type==='flag'){
  stroke(ctx,x,y+r*.46,x,y-r*.75,'#e3c68d',Math.max(1,r*.12));shape(ctx,[[x,y-r*.74],[x+r*.8,y-r*.61],[x+r*.55,y-r*.36],[x,y-r*.38]],b.factionColor??'#eb9966');return;
 }
 ellipse(ctx,x,y+r*.42,r,r*.44,'#14221db7');
 if(b.type==='well'){
  ellipse(ctx,x,y+r*.17,r*.78,r*.59,'#736f68');
  ellipse(ctx,x,y-r*.03,r*.76,r*.54,'#bcb098');
  ellipse(ctx,x,y-r*.04,r*.53,r*.34,'#293c3c');
  ellipse(ctx,x,y+r*.01,r*.42,r*.23,'#649896');
  stroke(ctx,x-r*.57,y+r*.20,x-r*.57,y-r*.67,'#76533d',Math.max(1,r*.13));
  stroke(ctx,x+r*.57,y+r*.20,x+r*.57,y-r*.67,'#76533d',Math.max(1,r*.13));
  stroke(ctx,x-r*.63,y-r*.65,x+r*.63,y-r*.65,'#aa8253',Math.max(1,r*.17));
  stroke(ctx,x,y-r*.64,x,y+r*.12,'#c7af86',Math.max(.7,r*.06));return;
 }
 if(architectureTent(b)){
  const a=architectureStyle(b,spec),angle=buildingAngle(b),light=seasonColor(a.tiles,'#eed6a6',.28),dark=seasonColor(a.tiles,'#39302f',.32);
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  const poly=(coords,col)=>shape(ctx,coords.map(([u,v])=>[u*r,v*r]),col),camp=campTentProfile(b);
  if(camp&&a.landmark==='bell'){
   const rim=architectureOutline(b).map(([u,v])=>[u/b.radius,v/b.radius]);
   for(let i=0;i<rim.length;i++)poly([[0,0],rim[i],rim[(i+1)%rim.length]],i%3===0?light:i%3===1?dark:a.tiles);
   dot(ctx,0,0,Math.max(.7,r*.057),light);
  }else if(a.landmark==='bell'){
   for(let i=0;i<8;i++){
    const t=i*Math.PI/4,q=t+Math.PI/4;
    poly([[0,0],[.82*Math.cos(t),.76*Math.sin(t)],[.82*Math.cos(q),.76*Math.sin(q)]],a.variant===9?i%2?light:dark:i%3===0?light:i%3===1?dark:a.tiles);
   }
   dot(ctx,0,0,Math.max(.7,r*.057),light);
  }else{
   const {w:width,h:depth}=camp?roomBounds(b):{};
   const v=camp?-width/b.radius:a.landmark==='wedge'?-.51:-.76;
   const s=camp?depth/b.radius:a.landmark==='bow'?.60:.74,n=camp?width/b.radius:.78;
   poly([[v,-s],[n*.87,-s],[n,0],[v,0]],light);
   poly([[v,0],[n,0],[n*.87,s],[v,s]],a.tiles);
   if(!architectureDoorless(b))poly([[.66,-.23],[.96,0],[.66,.23]],dark);
   if(a.landmark==='awning')for(const k of [-1,1])poly([[-.57,k*.44],[.59,k*.44],[.74,k*.88],[-.45,k*.88]],dark);
   if(z>15)for(const q of [-.43,0,.42])stroke(ctx,q*r,-s*r,q*r,s*r,'#3c2c2746',Math.max(1,z*.019));
  }
  ctx.restore();return;
 }
 ctx.fillStyle='#3c3e3b';ctx.fillRect(x-r*.75,y-r*.14,r*1.5,r*.61);
 const hue=roofs[b.type]??'#aaa';
 shape(ctx,[[x-r*.9,y-r*.05],[x-r*.56,y-r*.58],[x+r*.56,y-r*.58],[x+r*.9,y-r*.05]],hue);
 stroke(ctx,x-r*.30,y-r*.51,x+r*.31,y-r*.51,'#f3dca77b',Math.max(1,r*.05));

 if(z>16)label(ctx,br[b.type]??'⌂',x,y+r*.19,Math.max(10,Math.min(r*.52,24)),'#ebddbc');
}
const mapAtlases=new WeakMap(),classicPatchBanks=new WeakMap();
// Raster pixels sample the identical six-triangle hex color surface as
// relief. Pixels are only the Canvas output, not the terrain lattice.
// The cached atlas applies the surrounding exploration and chunk clips.
const classicGroundScratch=new WeakMap();
function classicGround(ctx,s,p,owner,cam,shade,x0,y0,x1,y1){
 const n=Math.min(cam.handheld?3:8,Math.max(2,Math.round(cam.scale/4))),w=(x1-x0+1)*n,h=(y1-y0+1)*n;
 const scale=cam.scale,ox=(x0-cam.x)*scale+cam.w/2,oy=(y0-cam.y)*scale+cam.h/2;
 const pixels=owner&&w*h<=900000?ctx.createImageData?.(w,h):null;
 if(!pixels?.data){
  for(const {q,r,x,y} of hexesOverRect(x0,y0,x1+1,y1+1,TERRAIN_HEX_RADIUS)){
   if(!explored(p,Math.floor(x),Math.floor(y)))continue;
   shape(ctx,groundOffsets.map(o=>[ox+(x+o.x-x0)*scale,oy+(y+o.y-y0)*scale]),groundCss(...shade.hex(q,r).center));
  }
  return;
 }
 const {data}=pixels;
 for(let j=0;j<h;j++){
  const wy=y0+(j+.5)/n;
  let oldQ=Infinity,oldR=Infinity,ink=null;
  for(let i=0;i<w;i++){
   const wx=x0+(i+.5)/n,[q,r]=terrainHex(wx,wy),k=4*(j*w+i);
   if(q!==oldQ||r!==oldR){oldQ=q;oldR=r;ink=shade.hex(q,r);}
   sampleGroundHex(ink,wx,wy,data,k);
   if(!cam.handheld&&scale>=14&&cam.mist?.mode!=='low'){const d=classicGroundBump(wx,wy,scale);for(let c=0;c<3;c++)data[k+c]*=d;}
   data[k+3]=255;
  }
 }
 let scratch=classicGroundScratch.get(owner);
 if(!scratch){const surface=owner.createElement('canvas');scratch={surface,layer:surface.getContext('2d')};classicGroundScratch.set(owner,scratch);}
 const {surface,layer}=scratch;
 if(surface.width!==w)surface.width=w;if(surface.height!==h)surface.height=h;
 if(!layer?.putImageData){
  for(const {q,r,x,y} of hexesOverRect(x0,y0,x1+1,y1+1,TERRAIN_HEX_RADIUS)){
   if(!explored(p,Math.floor(x),Math.floor(y)))continue;
   shape(ctx,groundOffsets.map(o=>[ox+(x+o.x-x0)*scale,oy+(y+o.y-y0)*scale]),groundCss(...shade.hex(q,r).center));
  }
  return;
 }
 layer.putImageData(pixels,0,0);
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(surface,ox,oy,w*scale/n,h*scale/n);ctx.restore();
}
// Classic art is selected by projected size rather than a world-space
// radius. Half the old pixel threshold keeps sprites detailed twice as
// far into zoom-out without changing explored tiles or scenery presence.
export function classicRichArt(scale,lowPower=false,drop=false){
 return scale>=(drop?8:lowPower?11.5:7);
}
function mapArt(ctx,s,p,cam,c,owner,falls,bridges,heraldry,bounds){
 const width=cam.w,height=cam.h,z=cam.scale;
 const X=x=>(x-cam.x)*z+width/2,Y=y=>(y-cam.y)*z+height/2;
 const mist=cam.mist,snow=Math.round(c.snowCover*14)/14,b=Math.round(c.blend*16)/16;
 const plants=leafColors[c.index].map((v,i)=>seasonColor(v,leafColors[c.blendTo][i],b));
 const shade=makeGroundShading(s,c,snow,b);
 const roadPalette=Object.fromEntries(Object.entries(roads).map(([k,v])=>[k,seasonColor(v,'#d7dfe1',snow*.39)]));
 ctx.fillStyle='#14242c';ctx.fillRect(0,0,width,height);
 const {x0,x1,y0,y1}=bounds,landRoads=[];
 classicGround(ctx,s,p,owner,cam,shade,x0,y0,x1,y1);
 const lx=Math.floor(x0/SIDE),rx=Math.floor(x1/SIDE),ly=Math.floor(y0/SIDE),ry=Math.floor(y1/SIDE);
 for(let cy=ly;cy<=ry;cy++)for(let cx=lx;cx<=rx;cx++){
  const mask=p.vision[cellKey(cx,cy)],sx=cx*SIDE,sy=cy*SIDE;if(!mask)continue;
  const claim=s.claims[cellKey(cx,cy)],ink=claim?(heraldry.banner(claim)?.color??'#e6b350'):null;
  for(let yy=0;yy<SIDE;yy++){
   const row=mask[yy];if(!row)continue;
   for(let xx=0;xx<SIDE;xx++){
    if(!(row&(1<<xx)))continue;
    const x=sx+xx,y=sy+yy;
    if(x<x0||x>x1||y<y0||y>y1)continue;
    const tx=X(x),ty=Y(y),raw=terrain(s,x,y);
    const t=raw==='river'?'sand':s.directed?surfaceAt(s,x,y):raw;
    if(s.fineWaterVersion!==1){
     const marineDepth=t==='ocean'?Math.max(0,tideLevel(s)-tileElevation(s,x,y)):null;
     if(marineDepth!==null&&marineDepth>0){ctx.globalAlpha=waterOpacity(marineDepth);ctx.fillStyle=waterColor(marineDepth);ctx.fillRect(tx,ty,z,z);ctx.globalAlpha=1;}
    }
    // The ocean reference and wet shoreline are drawn in the same hex
    // grid as freshwater. This static layer never samples foam or waves.
    if(s.fineWaterVersion===1&&tidalCell(s,x,y,raw))for(const c of fineWaterParentCells(x,y)){
     if(!chartedHex(p,c.q,c.r))continue;
     const wet=fineWaterCell(s,c.q,c.r,{legacy:false});
     if(!wet.sea)continue;
     ctx.globalAlpha=waterOpacity(wet.depth);
     shape(ctx,hexCorners(c.q,c.r,TERRAIN_HEX_RADIUS).map(v=>[X(v.x),Y(v.y)]),waterColor(wet.depth));
     ctx.globalAlpha=1;
    }
    if(raw==='river'&&s.fineWaterVersion!==1&&!s.waterFeeds&&!s.waters?.[cellKey(x,y)]){
     const bed=tileElevation(s,x,y),head=waterSurfaceLevel(s,x,y,bed,raw);
     if(head!==null){ctx.globalAlpha=waterOpacity(head-bed);ctx.fillStyle=waterColor(head-bed);ctx.fillRect(tx,ty,z,z);ctx.globalAlpha=1;}
    }
    if(!fogShown(mist,x+.5,y+.5,6,true))continue;
    if(z>5&&t==='peak')shape(ctx,[[tx+z*.18,ty+z*.83],[tx+z*.54,ty+z*.19],[tx+z*.81,ty+z*.84]],'#b2b4aa7f');
    if(claim){
     ctx.fillStyle=ink+'35';ctx.fillRect(tx,ty,z,z);
     if(z>6&&(!xx||!yy||xx===15||yy===15))stroke(ctx,tx,ty,tx+z,ty,ink+'87',.8);
    }
    const r=roadAt(s,x,y),tier=roadTier(s,x,y);
    const bridge=tier&&tier!=='foot'?bridgeRenderCell(s,x,y,(u,v)=>explored(p,u,v)):null;
    if(bridge)bridges.push({...bridge,hue:tier==='home'?(bridge.kind==='stone'?'#d6c6a4':'#c0a275'):roadPalette[bridge.kind]});
    if(tier&&!bridge?.deck)landRoads.push({x,y,r,tier});

   }
  }
 }
 // Paint foliage after the terrain, still inside this cached hex. A tall
 // canopy can enter this clipped hex from a root outside its old one-tile
 // ground bounds. Widen only this cheap, explored resource pass, not the
 // ground raster, road pass or the scheduler's per-frame paint budget.
 if(z>=8){
  const rich=classicRichArt(z,mist?.mode==='low');
  const rows=rich?CLASSIC_RESOURCE_ROWS:1,side=rich?2:1,ink={snow,plants};
  for(let y=y0;y<=y1+rows;y++){
   const plantsAtY=[];
   for(let x=x0-side;x<=x1+side;x++){
    if(!explored(p,x,y)||!fogShown(mist,x+.5,y+.5,6,true))continue;
     const nodes=resourceNodesAt(s,x,y);
     for(const node of nodes){
      if(y>y1+1&&!timberKind(node.kind))continue;
      const rx=node.x??x+.5,ry=node.y??y+.5;
      if(chartedWorld(p,rx,ry))plantsAtY.push({x,y,rx,ry,node});
     }
     if(y<=y1+1&&foliageVisible(cam)){
      const kind=terrain(s,x,y),row=kind==='forest'?woodlandCoverAt(s,x,y,kind,roadTier(s,x,y),nodes,c):null;
      if(row&&chartedWorld(p,row.x,row.y))plantsAtY.push({x,y,rx:row.x,ry:row.y,woodland:row});
     }
   }
   // The hover probe picks the frontmost root by these same coordinates.
   plantsAtY.sort((a,b)=>a.ry-b.ry||a.rx-b.rx);
   for(const {x,y,rx,ry,node,woodland} of plantsAtY){
    if(woodland){
     const size=z*woodland.scale,power=cam.handheld||cam.mist?.mode==='low';
     if(!classicRichArt(z,power)||!drawResourceSprite(ctx,'woodland:'+woodland.name,X(rx),Y(ry),size,woodland.variation,c))
      paintFoliageFlat(ctx,woodland.name,X(rx),Y(ry),size,woodland.variation,c,power?0:1);
     continue;
    }
    paintClassicResource(ctx,s,node,x,y,X(rx),Y(ry),cam,c,ink);
    if(rootedTimber(node.kind)&&Number.isFinite(node.fellAt)&&node.fellAt+TREE_FALL_SECONDS>=s.time-.5)falls.push({x:rx,y:ry,node});
   }
  }
 }
 // Paint each road-owned terrain hex just once. The underlying route
 // square is a lookup index only, never a square road surface.
 for(const {x,y} of landRoads)for(const h of roadLandHexesForCell(s,x,y)){
  if(!chartedHex(p,h.q,h.r))continue;
  classicRoadHex(ctx,hexCorners(h.q,h.r,TERRAIN_HEX_RADIUS).map(v=>[X(v.x),Y(v.y)]),roadFinish(h.kind,h.tier,snow));
 }

}
const mapRegionStamps=new WeakMap(),CLASSIC_PATCH=4;
export const CLASSIC_TILE_BUDGET=96;
function chooseClassicChartGroups(vision,x0,y0,x1,y1,edge,visit){
 const left=Math.floor(x0/edge),top=Math.floor(y0/edge),right=Math.floor(x1/edge),bottom=Math.floor(y1/edge);
 const area=(right-left+1)*(bottom-top+1);
 // Sparse world maps still benefit from a chart scan. In a large explored
 // world and a small view, look up only the chart groups that can be drawn.
 // This size estimate affects work selection, never what the player sees.
 if(area>0&&area<=12000&&area*3<=(classicChartSizes.get(vision)??0)){
  for(let cy=top;cy<=bottom;cy++)for(let cx=left;cx<=right;cx++){
   const id=cellKey(cx,cy),rows=vision[id];
   if(rows)visit(id,rows,cx,cy);
  }
  return;
 }
 let total=0;
 for(const id in vision){
  total++;
  const rows=vision[id],split=id.indexOf(',');
  if(!rows||split<1)continue;
  const cx=Number(id.slice(0,split)),cy=Number(id.slice(split+1));
  if(cx<left||cx>right||cy<top||cy>bottom)continue;
  visit(id,rows,cx,cy);
 }
 classicChartSizes.set(vision,total);
}
const classicChartSizes=new WeakMap();
export function classicPaintPlan(vision,x0,y0,x1,y1,focusX,focusY,edge=SIDE){
 const jobs=[];
 // Start from the sparse explored chart; a strategic camera can encompass
 // an enormous rectangle that contains almost no surveyed tiles.
 chooseClassicChartGroups(vision,x0,y0,x1,y1,edge,(id,rows,cx,cy)=>{
  const left=cx*edge,top=cy*edge;
  for(let dy=0;dy<edge;dy+=CLASSIC_PATCH)for(let dx=0;dx<edge;dx+=CLASSIC_PATCH){
   const a=left+dx,b=top+dy,c=Math.min(a+CLASSIC_PATCH,left+edge),d=Math.min(b+CLASSIC_PATCH,top+edge);
   if(a>x1||c<=x0||b>y1||d<=y0)continue;
   let any=false;
   const bits=((1<<(c-a))-1)<<dx;
   for(let j=dy;j<dy+d-b;j++)if(rows[j]&bits){any=true;break;}
   if(!any)continue;
   jobs.push({id:cellKey(a,b),chunk:id,cx,cy,a,b,c,d,rank:(a+(c-a)/2-focusX)**2+(b+(d-b)/2-focusY)**2});
  }
 });
 return jobs.sort((a,b)=>a.rank-b.rank||a.b-b.b||a.a-b.a);
}
// Discover work through the persisted chart, then load the intersecting
// 4-unit hexes. Keep old square chart stamps as input, not as paint bounds.

export function classicHexPaintPlan(vision,x0,y0,x1,y1,focusX,focusY){
 const out=new Map();
 const add=(left,top,right,bottom)=>{
  for(const h of hexesOverRect(left,top,right,bottom,CHUNK_HEX_RADIUS)){
   const id=hexKey(h.q,h.r);
   if(out.has(id))continue;
   const a=Math.floor(h.x-2),b=Math.floor(h.y-CHUNK_HEX_RADIUS);
   const c=Math.ceil(h.x+2),d=Math.ceil(h.y+CHUNK_HEX_RADIUS);
   if(a>x1||c<=x0||b>y1||d<=y0)continue;
   out.set(id,{id,a,b,c,d,hex:h,cost:14,rank:(h.x-focusX)**2+(h.y-focusY)**2});
  }
 };
 chooseClassicChartGroups(vision,x0,y0,x1,y1,SIDE,(_id,rows,cx,cy)=>{
  const left=cx*SIDE,top=cy*SIDE;
  // Adjacent covered square jobs have the same union as their combined
  // rectangle. Plan that rectangle once; each exact hex still gets its
  // own paint/clip job. No change to chart validity or render budgets.
  let open=[],next=[];
  for(let dy=0;dy<SIDE;dy+=CLASSIC_PATCH){
   const b=top+dy,d=b+CLASSIC_PATCH;
   if(b>y1||d<=y0)continue;
   let survey=0;
   for(let j=dy;j<dy+CLASSIC_PATCH;j++)survey|=rows[j];
   let run=null;
   for(let dx=0;dx<=SIDE;dx+=CLASSIC_PATCH){
    const a=left+dx,c=a+CLASSIC_PATCH;
    const occupied=dx<SIDE&&a<=x1&&c>x0&&!!(survey&(((1<<CLASSIC_PATCH)-1)<<dx));
    if(occupied){if(run===null)run=a;continue;}
    if(run===null)continue;
    const match=open.find(p=>p.left===run&&p.right===a&&p.bottom===b);
    if(match){match.bottom=d;next.push(match);}
    else next.push({left:run,top:b,right:a,bottom:d});
    run=null;
   }
   for(const a of open)if(!next.includes(a))add(a.left,a.top,a.right,a.bottom);
   open=next;next=[];
  }
  for(const a of open)add(a.left,a.top,a.right,a.bottom);
 });
 return [...out.values()].sort((a,b)=>a.rank-b.rank||a.b-b.b||a.a-b.a);
}
export function classicPaintFrame(queue,paint,{low=false,handheld=false,primer=false,wide=false,now=()=>performance.now()}={}){
 const start=now(),budget=handheld?56:low?96:wide?320:160,deadline=handheld?2.6:low?3.2:wide?5.8:4.5;
 let work=0,tiles=0;
 while(work<queue.length&&tiles<budget&&(!primer||work<1)&&(work===0||now()-start<deadline)){
  const q=queue[work],count=q.cost??(q.c-q.a)*(q.d-q.b);
  if(work&&tiles+count>budget)break;
  paint(q);work++;tiles+=count;
 }
 if(work)queue.splice(0,work);
 return {work,tiles,pending:queue.length};
}
function mergeClassicQueue(atlas,jobs){
 const previous=new Set(atlas.pending.map(q=>q.id));
 // Missing art first, then old queued refreshes. Ordinary fog/revision
 // changes can't keep restarting the nearest tile and starving the edge.
 atlas.pending=jobs.filter(q=>!atlas.parts.has(q.id)).concat(
  jobs.filter(q=>atlas.parts.has(q.id)&&previous.has(q.id)),
  jobs.filter(q=>atlas.parts.has(q.id)&&!previous.has(q.id)));
}
function drawClassicSites(ctx,s,p,cam,atlas,hudless){
 const z=cam.scale,X=x=>(x-cam.x)*z+cam.w/2,Y=y=>(y-cam.y)*z+cam.h/2;
 for(const site of atlas.sites.values()){
  if(!site||!explored(p,site.x,site.y))continue;
  const x=X(site.x),y=Y(site.y);
  if(x< -80||y< -40||x>cam.w+80||y>cam.h+40)continue;
  const n={camp:1,farm:2,village:4,town:6,city:9}[site.kind];
  if(z>9&&!s.director?.towns[site.id]){
   if(site.kind==='farm')for(let j=0;j<5;j++){
    const u=x-1.18*z+j*.47*z,v=y+.63*z;
    stroke(ctx,u,v,u,v+1.12*z,j%2?'#819250':'#bbb272',Math.max(1,z*.12));
   }
   for(let i=0;i<n;i++){
    const dx=(i%3-1)*1.04,dy=Math.floor(i/3)*.90-.5;
    building(ctx,{type:i%3===0?'house':'hovel',radius:.45,hp:100},x+dx*z,y+dy*z,z);
   }
  }
  if(!hudless){dot(ctx,x,y,Math.max(3,z*.12),'#ffca75');label(ctx,site.name,x,y-Math.max(z*.65,10),Math.max(10,Math.min(z*.49,16)));}
 }
}
function classicHexClaims(layer,s,p,cam,q,heraldry,claims){
 if(!claims.length)return;
 const X=x=>(x-cam.x)*cam.scale+cam.w/2,Y=y=>(y-cam.y)*cam.scale+cam.h/2;
 layer.save();layer.beginPath();
 for(let j=q.b-1;j<=q.d;j++)for(let i=q.a-1;i<=q.c;i++)
  if(explored(p,i,j))layer.rect(X(i),Y(j),cam.scale,cam.scale);
 layer.clip();
 for(const t of claims){
  if(!explored(p,t.x,t.y))continue;
  const banner=heraldry.banner(t.owner),ink=banner?.color??'#e6b350';
  const edges=hexCorners(t.q,t.r,TERRAIN_HEX_RADIUS).map(({x,y})=>({x:x+t.dx,y:y+t.dy}));
  layer.fillStyle=ink+'35';layer.beginPath();
  edges.forEach((v,i)=>i?layer.lineTo(X(v.x),Y(v.y)):layer.moveTo(X(v.x),Y(v.y)));
  layer.closePath();layer.fill();
  if(cam.scale>=6){
   layer.strokeStyle=ink+'a2';layer.lineWidth=.9;layer.beginPath();
   for(let j=0;j<6;j++){
    const a=edges[j],b=edges[(j+1)%6],x=(a.x+b.x)*.5,y=(a.y+b.y)*.5;
    const other=territoryAt(s,x+(x-t.x)*.09,y+(y-t.y)*.09);
    if(other===t.owner||other&&banner&&heraldry.banner(other)?.id===banner.id)continue;
    layer.moveTo(X(a.x),Y(a.y));layer.lineTo(X(b.x),Y(b.y));
   }
   layer.stroke();
  }
 }
 layer.restore();
}
// The map's backing art is a world-space hex tile, not a camera-scale
// bitmap. Zoom keeps reusing it until a genuinely different detail tier.
export function classicRasterScale(z,low=false){
 if(z<=5)return 5;
 if(z<6)return 5.75;
 if(z<8)return 7;
 if(z<12)return 10.5;
 if(z<14)return 12.5;
 if(z<19)return 16;
 return Math.min(100,Math.max(19,Math.round(z/5)*5));
}
function classicPatchMist(f,q){
 if(!f)return {pick:null,tag:'inside'};
 const x0=q.a-3,x1=q.c+3,y0=q.b-2,y1=q.d+6,r=f.outer+6;
 const farX=Math.max(Math.abs(x0-f.sx),Math.abs(x1-f.sx)),farY=Math.max(Math.abs(y0-f.sy),Math.abs(y1-f.sy));
 if(farX*farX+farY*farY<=r*r)return {pick:{...f,outer:1e10},tag:'inside'};
 const dx=Math.max(0,x0-f.sx,f.sx-x1),dy=Math.max(0,y0-f.sy,f.sy-y1);
 if(dx*dx+dy*dy>r*r)return {pick:{...f,sx:1e12,sy:1e12},tag:'outside'};
 return {pick:f,tag:fogStamp(f)};
}
function retainClassicPart(bank,id,entry,handheld){
 const old=bank.entries.get(id);if(old)bank.pixels-=old.pixels;
 bank.entries.delete(id);bank.entries.set(id,entry);bank.pixels+=entry.pixels;
 const limit=handheld?2200000:5600000,max=handheld?420:780;
 while(bank.entries.size>max||bank.pixels>limit&&bank.entries.size>1){
  const k=bank.entries.keys().next().value;
  bank.pixels-=bank.entries.get(k).pixels;bank.entries.delete(k);
 }
}
// Cartographic batches are cheap world-space previews of real terrain.
// The exact terrain atlas fills over them. All batches share the existing
// hex exploration mask, so quick coast silhouettes never unhide terrain.
const groupedMapBanks=new WeakMap(),overviewRoadBank=new WeakMap();
const GROUPED_SAMPLE_RADIUS=1.48;
export function classicOverviewPlan(vision,x0,y0,x1,y1,focusX,focusY,view=null){
 const jobs=[];
 chooseClassicChartGroups(vision,x0,y0,x1,y1,SIDE,(id,rows,cx,cy)=>{
  if(!rows.some(Boolean))return;
  const x=cx*SIDE,y=cy*SIDE;
  if(!Number.isFinite(x+y))return;
  const visible=!view||x<view.right&&x+SIDE>view.left&&y<view.bottom&&y+SIDE>view.top;
  jobs.push({id,x,y,visible,rank:(x+SIDE/2-focusX)**2+(y+SIDE/2-focusY)**2});
 });
 return jobs.sort((a,b)=>Number(b.visible)-Number(a.visible)||a.rank-b.rank||a.y-b.y||a.x-b.x);
}
function overviewRoads(s,q){
 let index=overviewRoadBank.get(s);
 if(!index||index.roads!==s.roads||index.revision!==s.mapRevision){
  index={roads:s.roads,revision:s.mapRevision,groups:new Map()};overviewRoadBank.set(s,index);
  for(const key in s.roads){
   const k=key.indexOf(',');if(k<1)continue;
   const x=Number(key.slice(0,k)),y=Number(key.slice(k+1));if(!Number.isFinite(x+y))continue;
   const group=cellKey(Math.floor(x/SIDE),Math.floor(y/SIDE)),a=index.groups.get(group)??[];
   a.push({x,y,kind:s.roads[key]});index.groups.set(group,a);
  }
 }
 return index.groups.get(q.id)??[];
}
function makeGroupedMapPart(owner,s,p,q,c,heraldry,quality,palette){
 const surface=owner.createElement('canvas'),factor=1/quality;
 surface.width=surface.height=SIDE*factor;
 const ctx=surface.getContext('2d'),data=ctx.createImageData(surface.width,surface.height),a=data.data;
 const snow=Math.round(c.snowCover*14)/14,snowRgb=[215,226,225],inks=new Map();
 for(let j=0;j<surface.height;j++)for(let i=0;i<surface.width;i++){
  let x=q.x+(i+.5)/factor,y=q.y+(j+.5)/factor;
  // Adjacent groups sample the same axial centers, rather than making
  // each canvas tile its own district of color.
  const k=4*(j*surface.width+i);
  // Never even sample uncharted source colors: filtering the little
  // atlas image must not bleed colors across the exploration frontier.
  if(!chartedWorld(p,x,y)){
   // A coarse texel may straddle the frontier. Pick a surveyed point
   // within that texel, never query hidden land. Final clip is exact.
   let found=false;
   for(let dy=0;dy<quality&&!found;dy++)for(let dx=0;dx<quality;dx++){
    const u=q.x+i*quality+dx+.5,v=q.y+j*quality+dy+.5;
    if(chartedWorld(p,u,v)){x=u;y=v;found=true;break;}
   }
   if(!found)continue;
  }
  const [u,v]=worldHex(x,y,GROUPED_SAMPLE_RADIUS),h=hexCenter(u,v,GROUPED_SAMPLE_RADIUS);
  const known=chartedWorld(p,h.x,h.y),ox=Math.floor(known?h.x:x),oy=Math.floor(known?h.y:y);
  const id=known?hexKey(u,v):'edge:'+cellKey(ox,oy);
  let rgb=inks.get(id);
  if(!rgb){
   const kind=terrain(s,ox,oy);
   const sea=kind==='ocean',wet=sea||kind==='river'||kind==='lake';
   const base=sea?[37,82,99]:wet?[54,111,141]:palette[kind]??palette.grass;
   const badge=s.hexTerritory===1?territoryAt(s,ox+.5,oy+.5):s.claims?.[q.id];
   const color=badge&&heraldry.banner(badge)?.color;
   const tint=color?.length===7?colorVector(color):null;
   const hill=(hash(s.seed,u,v,503)-.5)*9;
   rgb=base.map((c,k)=>Math.round(lerp(lerp(c+hill,snowRgb[k],wet?0:snow*.52),tint?tint[k]*255:c+hill,tint ? .17 : 0)));
   inks.set(id,rgb);
  }
  a[k]=rgb[0];a[k+1]=rgb[1];a[k+2]=rgb[2];a[k+3]=255;
 }
 ctx.putImageData(data,0,0);
 const route=overviewRoads(s,q);
 if(route.length){
  ctx.lineCap='round';ctx.lineWidth=Math.max(.45,factor*.78);ctx.strokeStyle='#c2ad80';
  ctx.beginPath();
  for(const {x,y} of route){
   if(!chartedWorld(p,x+.5,y+.5))continue;
   const a=(x+.5-q.x)*factor,b=(y+.5-q.y)*factor;
   for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
    const u=x+dx,v=y+dy;
    if(!s.roads[cellKey(u,v)]||!chartedWorld(p,u+.5,v+.5))continue;
    ctx.moveTo(a,b);ctx.lineTo(a+dx*factor*.52,b+dy*factor*.52);
   }
  }
  ctx.stroke();
 }
 return surface;
}
function classicGroupOverview(canvas,s,p,c,cam,atlas,heraldry,theme,version,primer){
 const z=cam.scale;
 if(!atlas.chartMask)return null;
 let bank=groupedMapBanks.get(canvas);
 if(!bank||bank.world!==s||bank.hero!==p||s.time+1e-6<bank.time||(p.fogRevision??0)<bank.fog){
  bank={world:s,hero:p,entries:new Map()};groupedMapBanks.set(canvas,bank);
 }
 bank.time=s.time;bank.fog=p.fogRevision??0;
 const scale=z,ratio=atlas.ratio,quality=4,pw=atlas.pw,ph=atlas.ph;
 const qualityMark=theme+'/'+quality+'/'+Math.floor(realmCalendarTime(s)/DAY*4)+'/'+classicClaimVersion(s);
 let overview=atlas.overview;
 if(!overview){
  const surface=canvas.ownerDocument.createElement('canvas');
  surface.width=Math.ceil(pw*ratio);surface.height=Math.ceil(ph*ratio);
  const layer=surface.getContext('2d');layer.setTransform(ratio,0,0,ratio,0,0);
  overview=atlas.overview={surface,layer,pending:[],done:new Map(),total:0,available:0};
 }
 if(overview.version!==version){
  const [x0,y0,x1,y1]=atlas.bounds,view={left:cam.x-cam.w/2/z,right:cam.x+cam.w/2/z,top:cam.y-cam.h/2/z,bottom:cam.y+cam.h/2/z};
  const all=classicOverviewPlan(p.vision,x0,y0,x1,y1,cam.x,cam.y,view);
  overview.total=all.filter(q=>q.visible).length;overview.available=all.length;
  overview.pending=all;overview.cursor=0;overview.version=version;
 }
 if(overview.cursor>=overview.pending.length){
  overview.remaining=overview.visiblePending=overview.work=overview.built=0;return overview;
 }
 const started=performance.now(),deadline=primer?1.65:cam.handheld?3.2:5.3,limit=primer?8:cam.handheld?64:192,budget=primer?4:cam.handheld?24:72;
 const palette=Object.fromEntries(groundKinds.map(k=>[k,colorVector(seasonColor(seasonGround[c.index][k],seasonGround[c.blendTo][k],Math.round(c.blend*16)/16)).map(x=>x*255)]));
 let built=0,work=0;
 while(overview.cursor<overview.pending.length&&work<limit&&(work===0||performance.now()-started<deadline)){
  const q=overview.pending[overview.cursor],id=q.id+'@'+quality,done=overview.done.get(q.id);
  let hit=bank.entries.get(id),stamp=hit?.stamp??{};
  const local=regionMapStamp(stamp,s,p,q.x-2,q.y-2,q.x+SIDE+1,q.y+SIDE+1),signature=local+'/'+qualityMark;
  if(done===signature){work++;overview.cursor++;continue;}
  if(!hit||hit.signature!==signature){
   if(built>=budget)break;
   const surface=makeGroupedMapPart(canvas.ownerDocument,s,p,q,c,heraldry,quality,palette);
   hit={surface,signature,stamp};built++;
   if(bank.entries.size>=704)bank.entries.delete(bank.entries.keys().next().value);
  }else bank.entries.delete(id);
  bank.entries.set(id,hit);
  const x=(q.x-atlas.x)*scale+pw/2,y=(q.y-atlas.y)*scale+ph/2;
  overview.layer.imageSmoothingEnabled=true;
  overview.layer.clearRect(x,y,SIDE*scale,SIDE*scale);
  overview.layer.drawImage(hit.surface,x,y,SIDE*scale,SIDE*scale);
  overview.done.set(q.id,signature);overview.cursor++;work++;
 }
 overview.remaining=overview.pending.length-overview.cursor;
 overview.visiblePending=Math.max(0,overview.total-overview.cursor);
 overview.work=work;overview.built=built;
 return overview;
}
const classicClaimVersions=new WeakMap();
function classicClaimVersion(s){
 let old=classicClaimVersions.get(s);
 if(old?.map===s.mapRevision&&old.claims===s.hexClaims&&old.legacy===s.claims)return old.version;
 const signature=JSON.stringify([s.hexClaims??null,s.claims??null]);
 const version=(old?.version??0)+Number(old?.signature!==signature);
 classicClaimVersions.set(s,{map:s.mapRevision,claims:s.hexClaims,legacy:s.claims,signature,version});return version;
}
function drawCachedMap(canvas,ctx,s,p,cam,c,heraldry){
 const primer=!ctx;
 const old=mapAtlases.get(canvas),z=cam.scale,w=cam.w,h=cam.h,pad=Math.max(112,z*2.6),ratio=Math.min(cam.handheld?1:1.5,canvas.width/Math.max(1,w));
 const scope=old&&old.world===s&&old.hero===p&&s.time+1e-6>=old.time&&(p.fogRevision??0)>=old.fog;
 const keep=scope&&old.scale===z&&old.w===w&&old.h===h&&old.ratio===ratio&&Math.abs(old.x-cam.x)*z<=pad*.75&&Math.abs(old.y-cam.y)*z<=pad*.75;
 const snap=v=>Math.round(v*z*ratio)/(z*ratio);
 const cx=keep?old.x:snap(cam.x),cy=keep?old.y:snap(cam.y),pw=w+pad*2,ph=h+pad*2,rx=pw/2/z,ry=ph/2/z;
 const x0=Math.floor(cx-rx)-1,x1=Math.ceil(cx+rx)+1,y0=Math.floor(cy-ry)-1,y1=Math.ceil(cy+ry)+1;
 let track=mapRegionStamps.get(canvas);if(!track){track={};mapRegionStamps.set(canvas,track);}
 const stamp=regionMapStamp(track,s,p,cx-rx,cy-ry,cx+rx,cy+ry);
 const theme=[heraldry.stamp,Number(!!cam.commandTopDown),Math.floor(realmCalendarTime(s)/DAY*4),fogStamp(cam.mist),s.seed,s.settlementGen,
  s.waterFeeds?0:s.waterRevision??0,c.index,c.blendTo,Math.round(c.blend*16),Math.round(c.snowCover*14),s.directed?Math.round(tideLevel(s)*6):0].join('/');
 const claimVersion=classicClaimVersion(s),version=theme+'/'+stamp+'/'+claimVersion+'/'+groundSoilStamp(s,x0,y0,x1,y1);
 const tileTheme=[heraldry.stamp,Number(!!cam.commandTopDown),cam.mist?.mode??'',s.seed,s.settlementGen,s.waterFeeds?0:s.waterRevision??0,c.index,c.blendTo,Math.round(c.blend*16),Math.round(c.snowCover*14)].join('/');
 let atlas=old,bank=classicPatchBanks.get(canvas);
 if(!scope||!bank){bank={entries:new Map(),pixels:0};classicPatchBanks.set(canvas,bank);}
 const artScale=classicRasterScale(z,cam.mist?.mode==='low'),artRatio=cam.handheld?1:Math.max(1,ratio);
 if(!keep){
  const surface=canvas.ownerDocument.createElement('canvas');
  surface.width=Math.ceil(pw*ratio);surface.height=Math.ceil(ph*ratio);
  const layer=surface.getContext('2d');layer.setTransform(ratio,0,0,ratio,0,0);
  const parts=new Map(),sites=new Map(),copied=new Set();let overview=null;
  if(scope){
   // Reproject the previous atlas while the new one is populated. It
   // carries only this same hero's explored art, never another save's.
   const scale=z/old.scale,dx=(old.x-cx)*z+pw/2-old.pw/2*scale,dy=(old.y-cy)*z+ph/2-old.ph/2*scale;
   layer.drawImage(old.surface,dx,dy,old.pw*scale,old.ph*scale);
   if(old.overview){
    const back=canvas.ownerDocument.createElement('canvas');back.width=surface.width;back.height=surface.height;
    const backLayer=back.getContext('2d');backLayer.setTransform(ratio,0,0,ratio,0,0);
    backLayer.drawImage(old.overview.surface,dx,dy,old.pw*scale,old.ph*scale);
    const done=new Map();
    for(const [id,sig] of old.overview.done){
     const [a,b]=id.split(',').map(Number),x=a*SIDE,y=b*SIDE;
     if(x>=old.bounds[0]+2&&y>=old.bounds[1]+2&&x+SIDE<=old.bounds[2]-2&&y+SIDE<=old.bounds[3]-2&&x>=x0&&y>=y0&&x+SIDE<=x1&&y+SIDE<=y1)done.set(id,sig);
    }
    overview={surface:back,layer:backLayer,pending:[],done,total:0,available:0};
   }
   for(const [id,v] of old.parts){
    const q=v.q;
    if(q.a>=x0&&q.b>=y0&&q.c<=x1&&q.d<=y1&&q.a>=old.bounds[0]+1&&q.b>=old.bounds[1]+1&&q.c<=old.bounds[2]-1&&q.d<=old.bounds[3]-1){
     copied.add(id);if(scale===1&&old.ratio===ratio)parts.set(id,v);
    }
   }
   for(const [id,v] of old.sites)if(v&&v.x>=x0&&v.x<=x1&&v.y>=y0&&v.y<=y1)sites.set(id,v);
  }
  atlas={surface,layer,w,h,pw,ph,pad,x:cx,y:cy,scale:z,ratio,parts,sites,copied,overview,pending:[],falls:[],bridges:[],world:s,hero:p,bounds:[x0,y0,x1,y1]};
  atlas.falling=new Map();atlas.crossings=new Map();
  for(const v of parts.values()){if(v.falls.length)atlas.falling.set(v.q.id,v.falls);if(v.bridges.length)atlas.crossings.set(v.q.id,v.bridges);}
  mapAtlases.set(canvas,atlas);
 }
 const atlasCam={...cam,x:cx,y:cy,w:pw,h:ph};
 if(atlas.version!==version){
  const jobs=classicHexPaintPlan(p.vision,x0,y0,x1,y1,cam.x,cam.y);
  const halfW=cam.w/(2*z),halfH=cam.h/(2*z);
  const visible=q=>q.b<cam.y+halfH&&q.d>cam.y-halfH&&q.a<cam.x+halfW&&q.c>cam.x-halfW;
  jobs.sort((a,b)=>Number(visible(b))-Number(visible(a))||a.rank-b.rank);
  mergeClassicQueue(atlas,jobs);
  // Cache the same chart boundary for dynamic water, snow and mist.
  if(!atlas.chartMask||atlas.chartRevision!==(p.fogRevision??0)){
   atlas.chartMask=exploredPath(p,atlasCam);
   atlas.chartRevision=p.fogRevision??0;
  }
  atlas.version=version;
 }
 const overview=atlas.pending.length||atlas.overview?classicGroupOverview(canvas,s,p,c,cam,atlas,heraldry,tileTheme,version,primer):null;
 atlas.time=s.time;atlas.fog=p.fogRevision??0;
 let altered=false,hits=0,paints=0;
 function use(q,allowPaint){
  const id=q.id+'@'+artScale+'/'+artRatio,key=bank.entries.get(id);
  if(!allowPaint&&!key)return false;
  const layers=atlas.parts.get(q.id),region=key?.region??layers?.region??{};
  const mist=classicPatchMist(cam.mist,q);
  const epoch=[s.mapRevision,p.fogRevision,s.soilPaintVersion,tileTheme,mist.tag,s.directed?Math.round(tideLevel(s)*6):0].join('/');
  const validated=key?.epoch===epoch;
  const local=validated?key.local:regionMapStamp(region,s,p,q.a,q.b,q.c,q.d+5);
  const tidal=key?.local===local?key.tidal:s.directed&&(()=>{
   for(let y=q.b-1;y<=q.d;y++)for(let x=q.a-1;x<=q.c;x++)if(tidalCell(s,x,y,terrain(s,x,y)))return true;
   return false;
  })();
  const artTheme=tileTheme+'/'+mist.tag+'/'+(tidal?Math.round(tideLevel(s)*6):0);
  let territorial=null;
  const claimSig=key?.claimVersion===claimVersion?key.claimSig:
   (territorial=[...territoryCells(s,q.a-.5,q.b-.5,q.c+.5,q.d+.5)]).map(v=>[v.x,v.y,v.owner].join(',')).join(';');
  const sig=validated?key.sig:local+'/'+groundSoilStamp(s,q.a,q.b,q.c,q.d)+'/'+claimSig;
  if(key?.sig===sig&&key.theme===artTheme){key.epoch=epoch;key.claimVersion=claimVersion;key.claimSig=claimSig;}
  if(layers&&layers.sig===sig&&layers.theme===artTheme)return true;
  let item=key;
  if(item?.sig!==sig||item?.theme!==artTheme){
   if(!allowPaint)return false;
   // Two spare pixels allow subpixel reprojection without cutting off the
   // shared halo. Store the original world position with the canvas.
   const inset=2,sz=artScale*artRatio;
   const surface=canvas.ownerDocument.createElement('canvas');
   surface.width=Math.ceil((q.c-q.a)*sz)+inset*2;surface.height=Math.ceil((q.d-q.b)*sz)+inset*2;
   const layer=surface.getContext('2d'),w=surface.width/artRatio,h=surface.height/artRatio;
   layer.setTransform(artRatio,0,0,artRatio,0,0);
   const left=q.a-inset/sz,top=q.b-inset/sz;
   const patchCam={...cam,mist:mist.pick,scale:artScale,x:left+w/(2*artScale),y:top+h/(2*artScale),w,h};
   const falls=[],bridges=[];
   layer.beginPath();
   const halo=.38/sz;
   hexCorners(q.hex.q,q.hex.r,CHUNK_HEX_RADIUS).forEach(({x,y},i)=>{
    const a=(x+(x-q.hex.x)*halo-left)*artScale,b=(y+(y-q.hex.y)*halo-top)*artScale;
    if(i)layer.lineTo(a,b);else layer.moveTo(a,b);
   });
   layer.closePath();layer.clip();
   const chart=exploredPath(p,patchCam,{x0:q.a-1,y0:q.b-1,x1:q.c,y1:q.d});
   if(chart)layer.clip(chart);
   mapArt(layer,s,p,patchCam,c,canvas.ownerDocument,falls,bridges,heraldry,{x0:q.a-1,y0:q.b-1,x1:q.c,y1:q.d});
   classicHexClaims(layer,s,p,patchCam,q,heraldry,territorial??[...territoryCells(s,q.a-.5,q.b-.5,q.c+.5,q.d+.5)]);
   const core=o=>hexKey(...streamingHex(o.x,o.y))===q.id;
   item={q,region,local,tidal,sig,epoch,claimVersion,claimSig,theme:artTheme,falls:falls.filter(core),bridges:bridges.filter(core),surface,left,top,
    w:w/artScale,h:h/artScale,pixels:surface.width*surface.height};
   retainClassicPart(bank,id,item,cam.handheld);paints++;
  }else{
   // Touch LRU on use. On a wheel zoom or a return visit the hot bank can
   // fill the atlas without running terrain generation or slope shading.
   bank.entries.delete(id);bank.entries.set(id,item);hits++;
  }
  atlas.layer.drawImage(item.surface,(item.left-cx)*z+pw/2,(item.top-cy)*z+ph/2,item.w*z,item.h*z);
  atlas.parts.set(q.id,item);
  if(item.falls.length){atlas.falling.set(q.id,item.falls);altered=true;}else if(atlas.falling.delete(q.id))altered=true;
  if(item.bridges.length){atlas.crossings.set(q.id,item.bridges);altered=true;}else if(atlas.crossings.delete(q.id))altered=true;
  for(let cy=Math.floor(q.b/SIDE);cy<=Math.floor((q.d-1)/SIDE);cy++)for(let cx=Math.floor(q.a/SIDE);cx<=Math.floor((q.c-1)/SIDE);cx++){
   const id=cellKey(cx,cy);
   if(!atlas.sites.has(id))atlas.sites.set(id,sitesFor(s,cx,cy,s.settlementGen)??null);
  }
  return true;
 }
 // Cheap hits get their own small batch so they don't spend the expensive
 // generation quota. Limit time and inspections for low-power handsets.
 if(atlas.pending.length&&bank.entries.size){
  const start=performance.now(),limit=Math.min(atlas.pending.length,primer?6:cam.handheld?42:96),remaining=[];
  let scanned=0;
  while(scanned<limit&&(scanned<4||performance.now()-start<(cam.handheld?1.1:2.35))){
   const q=atlas.pending[scanned++];
   if(!use(q,false))remaining.push(q);
  }
  // Leave the untouched suffix in place, even for an atlas-sized queue.
  if(remaining.length<scanned)atlas.pending.splice(0,scanned,...remaining);
 }
 // A cold first sweep favors coverage; then exact patches are never
 // starved by continuous pan/fog updates. Near/visible detail wins.
 atlas.paintTurn=(atlas.paintTurn??0)+1;
 const stats=overview?.visiblePending>0&&overview.work>0&&atlas.paintTurn%3!==0?{tiles:0,pending:atlas.pending.length}:
  classicPaintFrame(atlas.pending,q=>use(q,true),{low:cam.mist?.mode==='low',handheld:cam.handheld,primer,wide:!!overview});
 if(altered||!keep){
  atlas.falls=[...atlas.falling.values()].flat().filter(f=>f.node.fellAt+TREE_FALL_SECONDS>=s.time-.5);
  atlas.bridges=[...atlas.crossings.values()].flat();
 }
 if(ctx&&canvas.dataset){
  canvas.dataset.terrainChunkShape=volumetricTerrainActive(s)?'continuous-height':'hex';canvas.dataset.classicTerrainTiles=String(stats.tiles);canvas.dataset.classicTerrainPending=String(stats.pending);
  canvas.dataset.classicTerrainPaints=String(paints);canvas.dataset.classicTerrainCacheHits=String(hits);
  canvas.dataset.classicOverviewPending=String(overview?.visiblePending??0);
  canvas.dataset.classicOverviewOnscreen=String(overview?.total??0);
  canvas.dataset.classicOverviewBatch=String(overview?.work??0);
 }
 if(ctx){
  const x=(atlas.x-cam.x)*z-atlas.pad,y=(atlas.y-cam.y)*z-atlas.pad;
  ctx.fillStyle='#14242c';ctx.fillRect(0,0,cam.w,cam.h);
  ctx.save();clipClassicChart(ctx,cam,atlas);
  if(overview)ctx.drawImage(overview.surface,x,y,atlas.pw,atlas.ph);
  ctx.drawImage(atlas.surface,x,y,atlas.pw,atlas.ph);ctx.restore();
 }
 return atlas;
}
// Near the transition, spare desktop frames can prepare a single 2D patch.
export function primeClassicMap(canvas,s,p,cam){
 drawCachedMap(canvas,null,s,p,{...cam,scale:10.95},realmClimate(s),factionVisuals(s));
}
function exploredPath(p,cam,bounds){
 if(typeof Path2D!=='function')return null;
 const path=new Path2D(),z=cam.scale;
 if(typeof path.moveTo!=='function')return null;
 const box=bounds??{
  x0:Math.floor(cam.x-cam.w/2/z)-1,x1:Math.ceil(cam.x+cam.w/2/z)+1,
  y0:Math.floor(cam.y-cam.h/2/z)-1,y1:Math.ceil(cam.y+cam.h/2/z)+1
 };
 return appendExplorationHexPath(path,p,box,
  x=>(x-cam.x)*z+cam.w/2,y=>(y-cam.y)*z+cam.h/2);
}
function atlasContains(atlas,x,y,patch=hexKey(...streamingHex(x,y))){
 return atlas.parts.has(patch)||atlas.copied.has(patch)||
  !!atlas.overview?.done.has(cellKey(Math.floor(x/SIDE),Math.floor(y/SIDE)));
}
function clipClassicChart(ctx,cam,atlas){
 if(!atlas?.chartMask)return;
 const z=cam.scale,ox=(atlas.x-cam.x)*z-atlas.pad,oy=(atlas.y-cam.y)*z-atlas.pad;
 ctx.translate(ox,oy);ctx.clip(atlas.chartMask);ctx.translate(-ox,-oy);
}
function drawClassicMist(ctx,cam,atlas,time,darkness=0){
 const f=cam.mist;if(!f||!atlas?.chartMask)return;
 const z=cam.scale,x=(f.x-cam.x)*z+cam.w/2,y=(f.y-cam.y)*z+cam.h/2;
 const roll=.65*Math.sin(time*.34);
 const gradient=ctx.createRadialGradient(x,y,(f.inner+roll)*z,x,y,f.outer*z);
 const ink=[110-107*darkness,135-129*darkness,140-129*darkness].map(Math.round).join(',');
 for(const [t,a] of [[0,0],[.30,.17],[.68,.79],[1,.96]])gradient.addColorStop(t,'rgba('+ink+','+a+')');
 ctx.save();clipClassicChart(ctx,cam,atlas);
 ctx.fillStyle=gradient;ctx.fillRect(0,0,cam.w,cam.h);ctx.restore();
}
const waters2d=new WeakMap();
const EMPTY_2D_WATER={depth:0,visible:0,crest:0};
const equalWaterStyle=(a,b)=>a.depth===b.depth&&a.visible===b.visible&&a.crest===b.crest&&a.baked===b.baked;
function waterStyle(a,b,t){
 if(t===0||a===b)return a;if(t===1)return b;
 return {depth:waterMix(a.depth,b.depth,t),crest:waterMix(a.crest??0,b.crest??0,t),visible:waterMix(a.visible,b.visible,t),baked:b.baked??a.baked};
}
// Distant water remains a live map layer, but only refreshes a few times
// a second. Cache one path per ink instead of pushing a hex per frame.
function traceFineWater(path,rims,point){
 for(const rim of rims){
  for(const [i,v] of rim.entries()){
   const [x,y]=point?point(v):[v.x,v.y];
   if(i)path.lineTo(x,y);else path.moveTo(x,y);
  }
  path.closePath();
 }
}
function classicFarWater(s,p,atlas,sight,bounds,near,coarse){
 const paths=new Map(),fallback=[],clipCache=new Map();
 const parents=new Set(coarse);
 for(const row of fineWaterView(s,...bounds))parents.add(row.key);
 for(const id of parents){
  const [x,y]=id.split(',').map(Number);
  if(near(x,y)||!sight(x,y))continue;
  for(const a of fineWaterParentCells(x,y)){
   if(!chartedHex(p,a.q,a.r))continue;
   const patch=hexKey(...streamingHex(a.x,a.y));
   if(!atlasContains(atlas,a.x,a.y,patch))continue;
   const q=fineWaterCell(s,a.q,a.r);
   // The ground atlas already draws the open ocean, without wave tint.
   if(q.head===null||q.sea)continue;
   const d=q.depth,rims=fineWaterFootprint(s,q,clipCache);
   if(!d||!rims.length)continue;
   const band=d<.12?Math.ceil(d*80)/80:Math.round(d*16)/16;
   const ink=q.ice?'#a0c7d6':waterColor(band),alpha=q.ice?.84:waterOpacity(band);
   if(typeof Path2D!=='function'){fallback.push({rims,ink,alpha});continue;}
   const key=ink+'/'+alpha;let entry=paths.get(key);
   if(!entry){entry={ink,alpha,path:new Path2D()};paths.set(key,entry);}
   traceFineWater(entry.path,rims);
  }
 }
 return {paths,fallback};
}
export function drawMovingWater(canvas,ctx,s,p,cam,time,atlas){
 const z=cam.scale,w=cam.w,h=cam.h;
 const key=s.seed+'/'+p.id+'/'+p.role+'/'+(s.fineWaterVersion??0);
 const rx=Math.floor(cam.x/12)*12+6,ry=Math.floor(cam.y/12)*12+6,rw=Math.ceil(w/(2*z)/12)*12+12,rh=Math.ceil(h/(2*z)/12)*12+12;
 const modern=s.fineWaterVersion===1,eye=cam.spectator?cam:p,reach=cam.handheld?14:20;
 const nearX=Math.floor(eye.x/4)*4+2,nearY=Math.floor(eye.y/4)*4+2;
 const near=(x,y)=>Math.max(Math.abs(x+.5-nearX),Math.abs(y+.5-nearY))<=reach;
 const bounds=[rx-rw,ry-rh,rx+rw,ry+rh],farBeat=Math.floor(time/(cam.handheld?.20:.14));
 const viewMark=[fogStamp(cam.mist),key,rx,ry,rw,rh,p.fogRevision??0,nearX,nearY].join('/');
 let previous=waters2d.get(canvas);
 if(previous?.key!==key)previous=null;
 const farScope=[viewMark,atlas.parts.size,atlas.copied.size,atlas.overview?.done.size??0].join('/');
 const physical=[s.mapRevision??0,s.waterRevision??0,Math.round(tideLevel(s)*48)].join('/');
 const refreshFar=modern&&(!previous?.distant||previous.farScope!==farScope||(previous.spill!==(s.waterSpillRevision??0)||previous.farBeat!==farBeat)&&previous.farPhysical!==physical);
 const farStamp=refreshFar?farBeat:previous?.farBeat??farBeat;
 const version=[viewMark,physical,s.waterMotionRevision??0,modern?farScope+'/'+farStamp:''].join('/');
 if(previous?.version!==version){
  // Build physical candidates only when their revision, bank identity,
  // or view bounds change. Water outside the sight snapshot could never
  // contribute here, including to the distant-water path.
  const within=id=>{const [x,y]=id.split(',').map(Number);return x>=bounds[0]&&x<=bounds[2]&&y>=bounds[1]&&y<=bounds[3];};
  const bank=s.waterFeeds??s.waters,physicalKey=[s.waterRevision??0,modern,...bounds].join('/');
  const unchanged=previous?.physicalKey===physicalKey&&previous.voxelBank===s.voxelWater&&previous.nativeBank===bank;
  const physicalIds=unchanged?previous.physicalIds:new Set([...Object.keys(s.voxelWater??{}),...Object.keys(bank??{})].filter(within));
  const first=new Set(physicalIds);
  for(const id of Object.keys(s.waterMotion??{}))if(within(id))first.add(id);
  const ids=new Set([...first,...previous?.cells.keys()??[]]),cells=new Map();
  const fine=new Map(),fineParents=modern?new Set([...first,...previous?.fineParents??[]]):new Set();
  const nearKey=[physicalKey,nearX,nearY,reach].join('/');
  let nearFine=previous?.nearKey===nearKey&&previous.fineBank===s.fineWater?previous.nearFine:null;
  if(modern&&!nearFine){
   nearFine=[];
   for(const row of fineWaterView(s,Math.max(bounds[0],nearX-reach-1),Math.max(bounds[1],nearY-reach-1),
    Math.min(bounds[2],nearX+reach+1),Math.min(bounds[3],nearY+reach+1)))nearFine.push(row.key);
  }
  if(modern)for(const id of nearFine)fineParents.add(id);
  const spill=s.waterSpillRevision??0,source=[s.mapRevision??0,s.waterRevision??0,s.waterMotionRevision??0,Math.round(tideLevel(s)*48)].join('/');
  const cadence=source===previous?.source?previous.cadence:time;
  let blend=waterBlendDuration(time,previous?.cadence??null);
  const motionRev=s.waterMotionRevision??0,volumeRev=s.waterRevision??0;
  let waveAt=previous?.waveAt??null,volumeAt=previous?.volumeAt??null,waveCadence=previous?.waveCadence??0,volumeCadence=previous?.volumeCadence??0;
  if(s.waterFlowPace===2){
   const crest=previous?.motionRev!==motionRev;
   const observed=crest?waterTravelDuration(time,waveAt,waveCadence,.56):waterTravelDuration(time,volumeAt,volumeCadence,.24);
   blend=observed.duration;
   if(crest){waveAt=time;waveCadence=observed.cadence;}
   if(previous?.volumeRev!==volumeRev){volumeCadence=waterTravelDuration(time,volumeAt,volumeCadence,.24).cadence;volumeAt=time;}
  }
  if(s.fineWaterVersion===1)blend=Math.min(.23,blend);
  const duration=previous&&previous.spill!==spill?Math.min(.095,blend):blend;
  const sight=waterSightSnapshot(p,...bounds);
  const distant=refreshFar?classicFarWater(s,p,atlas,sight,bounds,near,first):previous?.distant??null;
  if(s.fineWaterVersion!==1)for(const id of ids){
   const old=previous?.cells.get(id),[x,y]=old?.point??id.split(',').map(Number);
   if(!sight(x,y)||!fogShown(cam.mist,x+.5,y+.5,8,true))continue;
   const bed=tileElevation(s,x,y),kind=terrain(s,x,y),marine=marineWaterAt(s,x,y,kind,bed);
   const base=waterSurfaceLevel(s,x,y,bed,kind,marine);
   const baked=base!==null&&(marine&&(s.directed||kind==='ocean')||
     kind==='river'&&!s.waterFeeds&&!s.waters?.[id]&&!s.voxelWater?.[id]);
   const head=waterRenderHead(s,x,y,bed,kind,marine,base);
   const to=head!==null&&first.has(id)?{depth:Math.max(0,head-bed),baked,crest:head-(base??head),visible:1}:EMPTY_2D_WATER;
   if(old&&equalWaterStyle(old.to,to)){cells.set(id,old);continue;}
   const from=old?waterStyle(old.from,old.to,waterBlend(time,old.start,old.duration)):previous?.sight(x,y)?EMPTY_2D_WATER:to;
   if(!from.visible&&!to.visible)continue;
   cells.set(id,{point:[x,y],from,to,start:time,duration});
  }
  const nextFineParents=new Set(),clipCache=new Map();
  for(const id of fineParents){
   const [x,y]=id.split(',').map(Number);
   if(!near(x,y)||!sight(x,y)||!fogShown(cam.mist,x+.5,y+.5,8,true))continue;
   for(const a of fineWaterParentCells(x,y)){
    if(!chartedHex(p,a.q,a.r))continue;
    const old=previous?.fine?.get(a.id),q=fineWaterCell(s,a.q,a.r);
    const to=q.head===null?0:q.sea?fineOceanCrest(s,q.x,q.y):q.depth;
    const from=old?waterMix(old.from,old.to,waterBlend(time,old.start,old.duration)):previous?.sight(x,y)?0:to;
    if(!from&&!to)continue;
    const drawHead=q.sea?null:fineWaterDrawLevel(s,q,clipCache);
    const sameGround=old?.groundRev===s.mapRevision&&old?.geoRev===s.geology?.revision;
    if(old&&old.to===to&&old.ice===q.ice&&old.sea===q.sea&&sameGround&&old.drawHead===drawHead)fine.set(a.id,old);
    else{
     const rims=q.sea?[hexCorners(a.q,a.r,TERRAIN_HEX_RADIUS)]:q.head===null?old?.rims??[]:fineWaterFootprint(s,q,clipCache);
     fine.set(a.id,{a,from,to,sea:q.sea,ice:q.ice||(old?.ice&&!to),start:time,duration,rims,drawHead,groundRev:s.mapRevision,geoRev:s.geology?.revision});
    }
    nextFineParents.add(id);
   }
  }
  previous={key,version,cells,fine,fineParents:nextFineParents,sight,spill,source,cadence,motionRev,volumeRev,waveAt,volumeAt,waveCadence,volumeCadence,distant,farScope,farBeat:farStamp,farPhysical:refreshFar?physical:previous?.farPhysical,physicalKey,physicalIds,voxelBank:s.voxelWater,nativeBank:bank,nearKey,nearFine,fineBank:s.fineWater};
  waters2d.set(canvas,previous);
 }
 const xmin=cam.x-w/2/z-1,xmax=cam.x+w/2/z,ymin=cam.y-h/2/z-1,ymax=cam.y+h/2/z;
 let shadeBudget=220;
 const plotted=(x,y,channel,otherwise)=>{
  const row=previous.cells.get(cellKey(x,y));if(!row)return otherwise;
  const t=waterBlend(time,row.start,row.duration);
  return waterMix(row.from.visible,row.to.visible,t)>.01?waterMix(row.from[channel],row.to[channel],t):otherwise;
 };
 const tinted=d=>waterColor(d).replace('rgb(','rgba(').replace(')',','+waterOpacity(d)+')');
 for(const [id,{point:[x,y],from,to,start,duration}] of previous.cells){
  const phase=waterBlend(time,start,duration);
  if(phase===1&&!to.visible){previous.cells.delete(id);continue;}
  if(x<xmin||x>xmax||y<ymin||y>ymax||!fogShown(cam.mist,x+.5,y+.5,3)||!explored(p,x,y))continue;
  // Draw water only over a completed/cached patch. The solver and the
  // interpolation clock keep running while the artwork loads.
  const key=hexKey(...streamingHex(x+.5,y+.5));
  if(!atlasContains(atlas,x+.5,y+.5,key))continue;
  const tx=(x-cam.x)*z+w/2,ty=(y-cam.y)*z+h/2;
  const sample=waterStyle(from,to,phase);
  if(sample.visible<=0)continue;
  // The minimap gradually reveals wet volume over its existing soil color
  // instead of switching the full tile on/off when a voxel crosses a border.
  ctx.globalAlpha=waterOpacity(sample.depth);
  if(!sample.baked){
   const d=sample.depth;
   let shaded=false;
   if(z>=6&&shadeBudget>0&&ctx.createLinearGradient){
    const gx=(plotted(x+1,y,'depth',d)-plotted(x-1,y,'depth',d))*.5;
    const gy=(plotted(x,y+1,'depth',d)-plotted(x,y-1,'depth',d))*.5;
    const extent=(Math.abs(gx)+Math.abs(gy))*.5,norm=gx*gx+gy*gy;
    if(extent>.045){
     const cx=tx+z*.5,cy=ty+z*.5,ux=z*gx*extent/norm,uy=z*gy*extent/norm;
     const ink=ctx.createLinearGradient(cx-ux,cy-uy,cx+ux,cy+uy);
     ink.addColorStop(0,tinted(d-extent));ink.addColorStop(.5,tinted(d));ink.addColorStop(1,tinted(d+extent));
     ctx.globalAlpha=1;ctx.fillStyle=ink;ctx.fillRect(tx,ty,z,z);
     ctx.globalAlpha=waterOpacity(d);shadeBudget--;shaded=true;
    }
   }
   if(!shaded){ctx.fillStyle=waterColor(d);ctx.fillRect(tx,ty,z,z);}
  }
  else if(Math.abs(sample.crest)>.004){
   // Baked ocean still moves in Classic: blend a broad, very faint wave
   // tint into the existing water instead of painting a white stroke.
   const crest=sample.crest,alpha=v=>Math.min(.07,Math.abs(v)*.23)*waterOpacity(sample.depth);
   const rgb=crest>0?'183,222,227':'23,47,72';
   const shade=v=>'rgba('+rgb+','+alpha(Math.sign(v)===Math.sign(crest)?v:0)+')';
   ctx.globalAlpha=1;
   ctx.fillStyle=shade(crest);
   if(z>=6&&shadeBudget>0&&ctx.createLinearGradient){
    const gx=(plotted(x+1,y,'crest',crest)-plotted(x-1,y,'crest',crest))*.5;
    const gy=(plotted(x,y+1,'crest',crest)-plotted(x,y-1,'crest',crest))*.5;
    const norm=gx*gx+gy*gy,extent=(Math.abs(gx)+Math.abs(gy))*.5;
    if(extent>.005){
     const cx=tx+z*.5,cy=ty+z*.5,ux=z*gx*extent/norm,uy=z*gy*extent/norm;
     const ink=ctx.createLinearGradient(cx-ux,cy-uy,cx+ux,cy+uy);
     ink.addColorStop(0,shade(crest-extent));ink.addColorStop(.5,shade(crest));ink.addColorStop(1,shade(crest+extent));
     ctx.fillStyle=ink;shadeBudget--;
    }
   }
   ctx.fillRect(tx,ty,z,z);
  }
  ctx.globalAlpha=1;
 }
 if(previous.distant?.paths.size){
  ctx.save();ctx.translate(w/2-cam.x*z,h/2-cam.y*z);ctx.scale(z,z);
  for(const {ink,alpha,path} of previous.distant.paths.values()){ctx.fillStyle=ink;ctx.globalAlpha=alpha;ctx.fill(path);}
  ctx.restore();
 }
 const toScreen=v=>[(v.x-cam.x)*z+w/2,(v.y-cam.y)*z+h/2];
 for(const {rims,ink,alpha} of previous.distant?.fallback??[]){
  ctx.globalAlpha=alpha;ctx.fillStyle=ink;ctx.beginPath();traceFineWater(ctx,rims,toScreen);ctx.fill();
 }
 for(const [id,{a,from,to,start,duration,ice,sea,rims}] of previous.fine??[]){
  const t=waterBlend(time,start,duration),depth=waterMix(from,to,t);
  if(t===1&&!to){previous.fine.delete(id);continue;}
  if(a.x<xmin||a.x>xmax+1||a.y<ymin||a.y>ymax+1||!fogShown(cam.mist,a.x,a.y,3)||!explored(p,a.x,a.y))continue;
  const patch=hexKey(...streamingHex(a.x,a.y));
  if(!atlasContains(atlas,a.x,a.y,patch))continue;
  if(sea){if(Math.abs(depth)<.003)continue;ctx.globalAlpha=Math.min(.06,Math.abs(depth)*.36);}
  else ctx.globalAlpha=ice?.84:waterOpacity(depth);
  const ink=sea?(depth>0?'#b4ddeb':'#244358'):ice?'#a0c7d6':waterColor(depth);
  if(rims?.length){ctx.fillStyle=ink;ctx.beginPath();traceFineWater(ctx,rims,toScreen);ctx.fill();}
 }
 ctx.globalAlpha=1;
}
function drawClassicSettledSnow(ctx,s,p,cam,atlas,X,Y,x0,y0,x1,y1,time){
 // Bounded presentation cache, sampled independently of the mesh/physics
 // tick. Distant snowfall remains the cached seasonal terrain tint.
 const mark=[x0,y0,x1,y1,p.fogRevision,Math.floor(time*3)].join('/');
 if(atlas.snowCache?.mark!==mark){
  const candidates=[];
  for(const [id,n] of Object.entries(s.snowWater)){
   const [x,y]=id.split(',').map(Number);
   if(x<x0||x>x1||y<y0||y>y1||!fogShown(cam.mist,x+.5,y+.5,2,true)||!explored(p,x,y))continue;
   candidates.push({x,y,n,rank:(x+.5-cam.x)**2+(y+.5-cam.y)**2});
  }
  candidates.sort((a,b)=>a.rank-b.rank||a.y-b.y||a.x-b.x);
  const items=[];
  for(const {x,y,n} of candidates.slice(0,cam.mist?.mode==='low'?75:140)){
   const ink='rgba(218,233,237,'+Math.min(.81,.26+.095*Math.sqrt(n))+')';
   for(const h of settledSnowHexes(x,y,n))if(chartedHex(p,h.q,h.r))items.push({h,ink,patch:hexKey(...streamingHex(h.x,h.y))});
  }
  atlas.snowCache={mark,items};
 }
 for(const {h,ink,patch} of atlas.snowCache.items)
  if(atlasContains(atlas,h.x,h.y,patch))shape(ctx,h.corners.map(v=>[X(v.x),Y(v.y)]),ink);
}
// The overhead view paints the very same snow footprint after roads,
// water and bridges. Accumulation changes coverage/opacity, not terrain
// coloration or the underlying road's saved shape.
const classicSnowColors=new WeakMap();
function classicSnowInk(ink){
 if(!classicSnowColors.has(ink))classicSnowColors.set(ink,ink.map(v=>Math.round(v*255)).join(','));
 return classicSnowColors.get(ink);
}
const classicSnowWhite=Object.freeze([1,1,1]);
function drawClassicVoxelSnow(ctx,s,p,cam,atlas,X,Y,x0,y0,x1,y1){
 const mark=[s.fineSnowRevision??0,s.snowDriftsVersion??0,s.snowTerrainVersion??0,s.mapRevision??0,s.geology?.revision??0,p.fogRevision??0,x0,y0,x1,y1].join('/');
 if(atlas.voxelSnow?.mark!==mark||atlas.voxelSnow?.source!==s.fineSnow){
  const groups=new Map(),see=(x,y)=>explored(p,x,y);
  for(const [id,units] of Object.entries(s.fineSnow??{})){
   if(!(units>0))continue;
   const [q,r]=id.split(',').map(Number),{x,y}=hexCenter(q,r,TERRAIN_HEX_RADIUS);
   if(x<x0||x>x1+1||y<y0||y>y1+1||!chartedHex(p,q,r))continue;
   const row=fineSnowSurface(s,q,r);
   if(!row?.units)continue;
   const skin=s.snowTerrainVersion===1,newSnow=skin||s.snowDriftsVersion===1;
   const sample=(a,b)=>a===q&&b===r?row:skin&&s.fineSnow?.[hexKey(a,b)]&&chartedHex(p,a,b)?fineSnowSurface(s,a,b):null;
   const shapes=row.deck!=null?(fineSnowRelief(s,q,r,sample,see)?.top??[])
      .map(poly=>({rim:poly,ink:poly[0].ink})):
    skin?connectedSnowPlan(q,r,row.depth,(a,b)=>{
     const other=sample(a,b);return other&&other.ice===row.ice&&other.deck===null?other.depth:0;
    }).map(rim=>({rim,ink:classicSnowWhite})):
    newSnow?snowDiamondPlan(x,y,units):[{rim:hexCorners(q,r,TERRAIN_HEX_RADIUS),ink:classicSnowWhite}];
   const alpha=newSnow?1:units>=12?1:units>=6?.84:units>=3?.68:.48;
   const patch=hexKey(...streamingHex(x,y)),byInk=new Map();
   for(const {rim,ink} of shapes){
    const color=classicSnowInk(ink);
    if(!byInk.has(color))byInk.set(color,[]);
    byInk.get(color).push(rim);
   }
   for(const [color,polys] of byInk){
    const style=alpha+'/'+color,rows=groups.get(style)??[];
    rows.push({polys,patch,x,y});
    groups.set(style,rows);
   }
  }
  atlas.voxelSnow={mark,groups,source:s.fineSnow};
 }
 ctx.save();
 for(const [style,rows] of atlas.voxelSnow.groups){
  const [alpha,color]=style.split('/');
  ctx.beginPath();let count=0;
  for(const {polys,patch,x,y} of rows){
   if(!fogShown(cam.mist,x,y,2,true)||!atlasContains(atlas,x,y,patch))continue;
   for(const poly of polys){
    ctx.moveTo(X(poly[0].x),Y(poly[0].y));
    for(const v of poly.slice(1))ctx.lineTo(X(v.x),Y(v.y));
    ctx.closePath();count++;
   }
  }
  if(count){ctx.globalAlpha=Number(alpha);ctx.fillStyle='rgb('+color+')';ctx.fill();}
 }
 ctx.restore();
}
const hinges=new Map();
// Above the atlas zoom, roofing and interior cutaways use the same footprint.
export function houseView(b,eye,zoom){
 const near=zoom>=12&&(inRoom(b,eye.x,eye.y)||distance(eye,b)<=b.radius+1.15);
 return near?eye.inside===b.id?houseLevel(eye):0:null;
}
export function roomPresentation(s,b,eye,zoom,firstPerson=false){
 if(s.roomArchitecture!==1||b.hp<=0||b.type==='flag'||b.type==='well'||b.fortWall)return null;
 if(eye.inside===b.id)return {mode:'inside',story:houseLevel(eye),furniture:true};
 const near=distance(eye,b)<=b.radius+(firstPerson?8:4.2);
 if(firstPerson)return near?{mode:'facade',story:null,furniture:true,windows:true}:null;
 return null; // Exterior structures stay solid until they block this camera.
}
function houseRoof(ctx,b,x,y,z,snow,spec){
 ctx.save();ctx.translate(x,y);ctx.rotate(buildingAngle(b));
 const {w,h}=roomBounds(b),style=architectureStyle(b,spec),p=architectureOutline(b,.14),main=style.tiles;
 const upper=seasonColor(main,'#f1dbb4',.22+snow*.46),lower=seasonColor(main,'#2e251f',.25-snow*.12);
 const path=(poly,c)=>shape(ctx,poly.map(([u,v])=>[u*z,v*z]),c);
 const ridge=(style.variant&2)?h*.11:0;
 const covers=['crenel','pavilion','mill','kiln','buttress','turf','lowhip','halfhip'];
 const accent=seasonColor(main,'#463329',.31);
 ellipse(ctx,0,h*.52*z,w*z*1.2,h*z*.86,'#171e23ba');
 path(p,lower);
 if(covers.includes(style.roof)){
  for(let i=0;i<p.length;i++){
   const a=p[i],d=p[(i+1)%p.length],m=[(a[0]+d[0])*.5,(a[1]+d[1])*.5];
   if(style.roof==='crenel'){
    if(i%2===0)stroke(ctx,a[0]*z,a[1]*z,d[0]*z,d[1]*z,upper,z*.12);
    dot(ctx,m[0]*z,m[1]*z,z*.075,upper);
   }else path([[0,ridge],a,d],i%3===1?upper:i%3===2?main:lower);
  }
 }else{
  const over=.14;
  path([[-w-over,-h-over],[w+over,-h-over],[w*.91,ridge],[-w*.91,ridge]],upper);
  path([[-w*.91,ridge],[w*.91,ridge],[w+over,h+over],[-w-over,h+over]],seasonColor(lower,'#dce9ec',snow*.53));
  stroke(ctx,-w*.91*z,ridge*z,w*.91*z,ridge*z,seasonColor(main,'#f5dca7',.33+snow*.30),Math.max(.65,z*.05));
  if(z>16&&style.roof!=='lean'&&style.roof!=='shed')for(let j=1;j<=3;j++)
   stroke(ctx,-w*z,h*z*j*.25,w*z,h*z*j*.25,'#1b171625',Math.max(1,z*.022));
 }
 if(z>=11&&['forge','kiln','jetty','stepped','lobby'].includes(style.roof)){
  const chimney=(style.variant&1?.47:-.47)*w*z;
  ctx.fillStyle='#65554e';ctx.fillRect(chimney,-h*.48*z,z*.23,z*.29);
  ctx.fillStyle='#bb987a';ctx.fillRect(chimney-z*.025,-h*.51*z,z*.28,z*.078);
 }
 if(z>=10&&style.roof==='schoolbell'){
  const x=w*.64*z,y=ridge*z;
  ctx.fillStyle='#282f2b';ctx.fillRect(x-z*.23,y-z*.21,z*.46,z*.42);
  ctx.fillStyle=upper;ctx.fillRect(x-z*.18,y-z*.16,z*.36,z*.32);
  stroke(ctx,x-z*.16,y,x+z*.16,y,'#bf9c52',Math.max(.9,z*.058));
 }
 if(z>=9&&style.roof==='hayloft')
  path([[-w*.92,h*.91],[w*.92,h*.91],[w*1.06,h*1.48],[-w*1.06,h*1.48]],lower);
 if(z>=9&&style.roof==='mill'){
  ellipse(ctx,-w*.43*z,(h+.17)*z,.47*z,.15*z,'#5d4633');
  for(const j of [-1,0,1])stroke(ctx,(-w*.43+j*.17)*z,h*z,(-w*.43+j*.17)*z,(h+.27)*z,'#ba9261',z*.06);
 }
 if(['cross','double','wealden'].includes(style.roof)){
  const wings=style.roof==='cross'?[w*.36]:[-w*.51,w*.53];
  for(const u of wings){
   const q=w*(wings.length===1?.42:.30);
   path([[u-q,h],[u-q,.11*h],[u,.31*h],[u,1.13*h]],lower);
   path([[u+q,h],[u+q,.11*h],[u,.31*h],[u,1.13*h]],upper);
  }
 }
 if(style.roof==='clerestory')
  path([[-w*.56,-h*.19],[w*.56,-h*.19],[w*.56,h*.19],[-w*.56,h*.19]],upper);
 if(style.roof==='turret')ellipse(ctx,-w*.66*z,h*.53*z,.24*z,.23*z,lower);
 if(style.roof==='stepped')for(const k of [-1,1])
  stroke(ctx,k*w*z,-h*z,k*w*z,h*z,accent,Math.max(1,z*.12));
 if(z>=21&&style.roof!=='crenel'&&!covers.includes(style.roof)&&!['shed','lean'].includes(style.roof)){
  for(const sign of [-1,1])for(let j=1;j<5;j++){
   const v=ridge+(sign*h-ridge)*j*.17,ink=style.covering==='thatch'?'#e7c8794a':'#49362e48';
   stroke(ctx,-w*.93*z,v*z,w*.93*z,v*z,ink,Math.max(.65,z*.018));
  }
 }
 if(z>=14)for(const [x,y,k] of ({
  bins:[[.62,.75,'#a48b59']],timber:[[-.54,.76,'#b6905f']],pots:[[.59,.71,'#aa7153']],
  glass:[[.44,.75,'#73938b']],vats:[[.72,.66,'#786851'],[.72,-.66,'#786851']],
  school:[[-.52,.62,'#697a73']],post:[[.61,-.66,'#d4b67f']],inn:[[.72,-.66,'#bd865d']],
  loom:[[-.63,.67,'#bba287']],drying:[[-.65,.71,'#a07e76']],hay:[[-.60,.66,'#ac9053']],
  oven:[[.51,.69,'#9b6b53']],anvil:[[.64,.74,'#50535b']],target:[[-.66,.69,'#9c553a']]
 }[style.landmark]??[]))dot(ctx,x*w*z,y*h*z,Math.max(1.2,z*.104),k);
 ctx.restore();
}
function paintFurnitureFlat(ctx,entry,z,posters=[]){
 const {kind,x,y,w,d,t,ink,trim}=entry;
 ctx.save();ctx.translate(x*z,y*z);if(entry.angle)ctx.rotate(entry.angle);
 if(drawPlacedLightModelFlat(ctx,entry,z)){ctx.restore();return;}
 if(kind==='noticeBoard'){
  // A readable top-down representation of the vertical board; no change
  // to the actual placement footprint or interaction targets.
  const face=Math.max(w*z,t*z*.42),width=d*z;
  ctx.fillStyle=ink;ctx.fillRect(-w*z*.5,-width*.5,face,width);
  ctx.fillStyle='#ad885a';ctx.fillRect(-w*z*.5+face*.08,-width*.44,face*.84,width*.88);
  for(const p of noticePosterLayout(posters)){
   const px=-w*z*.5+face*(.91-.82*(p.v+p.h/2)),py=width*(p.u-p.w/2);
   const pw=face*.82*p.h,ph=width*p.w;
   ctx.fillStyle=p.paper;ctx.fillRect(px,py,pw,ph);
   ctx.fillStyle='#695139';ctx.fillRect(px+pw*.22,py+ph*.18,pw*.10,ph*.64);
   ctx.fillStyle=p.seal;ctx.fillRect(px+pw*.72,py+ph*.71,pw*.13,ph*.16);
  }
  ctx.restore();return;
 }
 if(['vat','millstone','jar','wheel','barrel','basket','sack','bowl','brazier','kiln','target'].includes(kind)){
  ellipse(ctx,0,0,w*z*.53,d*z*.53,ink);ellipse(ctx,0,-z*.025,w*z*.36,d*z*.35,trim);
 }else{
  ctx.fillStyle=ink;ctx.fillRect(-w*z*.5,-d*z*.5,w*z,d*z);
  ctx.fillStyle=trim;ctx.fillRect(-w*z*.42,-d*z*.38,w*z*.84,Math.max(1,d*z*.24));
  if(z>=18&&kind==='cot'){ctx.fillStyle='#eee1c6';ctx.fillRect(-w*z*.42,-d*z*.32,w*z*.22,d*z*.64);}
 }
 ctx.restore();
}
// Draw a temporary ghost only; neither renderer adds it to the world. The
// outline uses the full rotated placement footprint rather than a radius.
export function drawFurnitureGhost(ctx,s,cam,preview,relief=false){
 if(!preview)return false;
 const {x,y,w,d}=preview;
 if(![x,y,w,d].every(Number.isFinite)||w<=0||d<=0)return false;
 const b=s.buildings?.[preview.building],worldAngle=Number.isFinite(preview.angle)?preview.angle:0;
 const c=Math.cos(worldAngle),sn=Math.sin(worldAngle),story=Number.isInteger(preview.story)?preview.story:0;
 const offset=Number.isFinite(preview.z)?preview.z:0;
 const base=relief?(Number.isFinite(preview.worldZ)?preview.worldZ-offset:
  (b?reliefHeight(s,b.x,b.y):reliefHeight(s,x,y))+story*ROOM_HEIGHT+(Number.isFinite(preview.z)?0:.055)):0;
 const ground=base+offset;
 const project=(u,v,h)=>relief?reliefProject(cam,u,v,h):{x:(u-cam.x)*cam.scale+cam.w*.5,y:(v-cam.y)*cam.scale+cam.h*.5,depth:0};
 const center=project(x,y,ground);
 if(center.behind||center.x<-60||center.x>cam.w+60||center.y<-60||center.y>cam.h+60)return false;
 const outline=[[-w*.5,-d*.5],[w*.5,-d*.5],[w*.5,d*.5],[-w*.5,d*.5]].map(([u,v])=>
  project(x+u*c-v*sn,y+u*sn+v*c,ground));
 if(outline.some(q=>q.behind))return false;
 const polygon=q=>{
  ctx.beginPath();ctx.moveTo(q[0].x,q[0].y);
  for(let i=1;i<q.length;i++)ctx.lineTo(q[i].x,q[i].y);
  ctx.closePath();
 };
 ctx.save();
 try{
  ctx.globalAlpha=.32;
  ctx.fillStyle=preview.valid?'#4dcf99':'#df6254';polygon(outline);ctx.fill();
  if(relief){
   const faces=[];
   const keepFace=(poly,color,alpha)=>{
    if(poly.some(q=>q.behind))return;
    faces.push({q:poly,alpha,color,depth:poly.reduce((n,q)=>n+q.depth,0)/poly.length});
   };
   const mesh={wayfarer:!cam.fp&&!cam.commandTopDown,tri(a,b,c,ink){keepFace([a,b,c].map(q=>project(...q)),ink,.62);},
    quad(a,b,c,d,ink){keepFace([a,b,c,d].map(q=>project(...q)),ink,.48);},
    box(x,y,z,w,d,h,color,a=0){
    const c=Math.cos(a),s=Math.sin(a);
    const a0=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]],rim=(rise)=>a0.map(([u,v])=>project(x+u*c-v*s,y+u*s+v*c,z+rise));
    const base=rim(0),top=rim(h),keep=(q,alpha)=>{
     if(q.some(p=>p.behind))return;
     faces.push({q,alpha,color,depth:q.reduce((t,p)=>t+p.depth,0)/q.length});
    };
    keep(top,.69);
    for(let i=0;i<4;i++){
     const n=(i+1)%4;
     const a=base[i],b=base[n],c=top[i];
     if((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)<0)keep([a,b,top[n],c],.43);
    }
   }};
   if(preview.yardKind)addYardProp(mesh,{...preview,kind:preview.yardKind},ground);
   else addFurnitureModel(mesh,preview,base);
   faces.sort((a,b)=>a.depth-b.depth);
   for(const f of faces){ctx.fillStyle=f.color;ctx.globalAlpha=f.alpha;polygon(f.q);ctx.fill();}
  }else{
   ctx.translate(center.x,center.y);ctx.globalAlpha=.67;
   if(preview.yardKind)drawYardProp(ctx,{...preview,kind:preview.yardKind},0,0,cam.scale);
   else paintFurnitureFlat(ctx,{...preview,x:0,y:0},cam.scale);
   ctx.translate(-center.x,-center.y);
  }
  ctx.globalAlpha=.91;ctx.lineWidth=1.6;ctx.strokeStyle=preview.valid?'#a6f3c6':'#ff9b91';
  ctx.setLineDash([5,3]);polygon(outline);ctx.stroke();
 }finally{ctx.restore();}
 return true;
}
function floorPlan(ctx,b,x,y,z,tm,spec=null,story=0,pulse=null,roomView=null,posters=[]){
 ctx.save();ctx.translate(x,y);ctx.rotate(buildingAngle(b));
 const {gap}=roomBounds(b),poly=architectureOutline(b);
 const groundFloor=story===0;
 shape(ctx,poly.map(([u,v])=>[u*z,v*z]),roomView?story===2?'#51493c':story===1?'#715844':'#654f39':story===2?'#5d5544':story===1?'#7e624b':'#715941');
 for(const entry of architectureFurnishings(b,story,spec).sort((a,b)=>(a.z??0)-(b.z??0)))contactPaint(ctx,pulse?.sel==='bed'&&pulse.furniture===entry.id?{...pulse,sel:'furniture',id:entry.id}:pulse,entry,['furniture'],()=>paintFurnitureFlat(ctx,entry,z,posters));
 if(spec){
   if(spec.screen){
    const v=spec.screen;stroke(ctx,v.u*z,v.v0*z,v.u*z,v.v1*z,'#382d28',Math.max(1.2,z*.13));
    stroke(ctx,v.u*z,v.v0*z,v.u*z,v.v1*z,'#a37e5d',Math.max(1,z*.045));
   }
   for(const wall of spec.partitions?.find(q=>q.floor===story)?.segments??[]){
    stroke(ctx,wall.u0*z,wall.v0*z,wall.u1*z,wall.v1*z,'#362927',Math.max(1.4,z*.12));
    stroke(ctx,wall.u0*z,wall.v0*z,wall.u1*z,wall.v1*z,'#bb9871',Math.max(1,z*.044));
   }
   if(b.type==='tavern'&&story===1)for(const r of spec.tavernRooms??[]){
    const open=roomView?.tavernRoom===r.id,edge=r.u-r.gap;
    stroke(ctx,edge*z,r.hallV*z,(open?edge:r.u+r.gap)*z,(open?r.hallV-.55:r.hallV)*z,'#4a3527',Math.max(2,z*.095));
    if(!open)dot(ctx,(r.u+r.gap-.09)*z,r.hallV*z,Math.max(1,z*.035),'#d5b276');
   }
   for(const stair of spec.ramps.filter(q=>q.lower===story||q.lower+1===story)){
    const {from,to,v,half}=stair,x0=Math.min(from,to)*z,x1=Math.max(from,to)*z,up=stair.lower===story;
    ctx.fillStyle=up?'#392a23':'#292831';ctx.fillRect(x0-.05*z,(v-half)*z,x1-x0+.10*z,2*half*z);
    for(let i=0;i<=9;i++){
     const u=(from+(to-from)*i/9)*z;
     stroke(ctx,u,(v-half)*z,u,(v+half)*z,up?'#c59d77':'#a2a5b6',Math.max(.8,z*.038));
    }
    const dir=Math.sign(to-from)*(up?1:-1),center=(from+to)*.5*z,mid=v*z;
    shape(ctx,[[center+.21*z*dir,mid],[center-.13*z*dir,mid-z*.13],[center-.13*z*dir,mid+z*.13]],up?'#f6d29a':'#cbd5ed');
    if(z>19)label(ctx,up?'UP':'DOWN',center,mid+2*half*z,Math.min(14,z*.45),up?'#f5dbad':'#d3e5ff');
   }
 }
 if(groundFloor&&z>=8){const mount=buildingSconce(b,false);if(mount)paintFurnitureFlat(ctx,mount,z);}
 const wall=Math.max(2,z*.16),c=roomView?.mode==='section'?'#49372d':'#41362c';
 const wing=Math.min(gap,Math.max(.10,poly[1][1]-.025)),dy=wing*z;
 for(let i=0;i<poly.length;i++){
  const [x,y]=poly[i],[u,v]=poly[(i+1)%poly.length];
  if(i===0&&groundFloor){
   if(y< -wing)stroke(ctx,x*z,y*z,u*z,-dy,c,wall);
   if(v>wing)stroke(ctx,x*z,dy,u*z,v*z,c,wall);
  }else stroke(ctx,x*z,y*z,u*z,v*z,c,wall);
 }
 ctx.restore();
}
export function drawClassicBuildingDoor(ctx,b,x,y,z,tm,pulse=null){
 if(!(b.hp>0)||b.buried||b.type==='flag'||b.type==='well'||architectureDoorless(b)||b.door?.hp===0)return false;
 const door=b.door??{},poly=architectureOutline(b),{w,gap}=roomBounds(b);
 const prev=hinges.get(b.id)??{angle:door.open?1:0,t:tm};
 prev.angle+=(Number(!!door.open)-prev.angle)*Math.min(1,Math.max(0,(tm-prev.t)*14));prev.t=tm;hinges.set(b.id,prev);
 const wing=Math.min(gap,Math.max(.10,poly[1][1]-.025))*z;
 const q=prev.angle*Math.PI*.5,len=wing*2,r=w*z;
 ctx.save();
 ctx.globalAlpha=1;
 ctx.translate(x,y);ctx.rotate(buildingAngle(b));
 contactPaint(ctx,pulse,b,['door'],()=>stroke(ctx,r,wing,r+Math.sin(q)*len,wing-Math.cos(q)*len,door.concealed&&!door.open&&!door.hingeBroken?'#41362c':door.locked?'#d47b5d':'#edba75',Math.max(2,z*(door.concealed&&!door.open ? .16 : .12))));
 if(door.crevice&&!door.open)stroke(ctx,r-z*.1,0,r+z*.1,0,'#111d24',Math.max(.55,z/60));
 ctx.restore();
 return true;
}
// Classic draws the same stage model with a shallow elevation offset; it
// stays in the world pass rather than adding an always-on overlay or a hitbox.
const classicSiteArt=new Map();
export function drawClassicConstructionArt(ctx,X,Y,scale,paint,stamp=null){
 let faces=stamp&&classicSiteArt.get(stamp);
 if(!faces){
  faces=[];
  const face=(pts,ink)=>faces.push({pts,ink,depth:pts.reduce((v,p)=>v+p[1]+p[2]*.46,0)/pts.length});
  paint({
  tri(a,b,c,ink){face([a,b,c],ink);},
  box(x,y,z,w,d,h,ink,angle=0){
   if(!(h>0))return;
   const c=Math.cos(angle),s=Math.sin(angle);
   const lo=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>[x+u*c-v*s,y+u*s+v*c,z]);
   const hi=lo.map(([x,y,z])=>[x,y,z+h]);
   for(let i=0;i<4;i++){const j=(i+1)%4;face([lo[i],lo[j],hi[j],hi[i]],i%2?ink:seasonColor(ink,'#241d18',.22));}
   face(hi,ink);
  }
  });
  faces.sort((a,b)=>a.depth-b.depth);
  if(stamp){
   if(classicSiteArt.size>=192)classicSiteArt.delete(classicSiteArt.keys().next().value);
   classicSiteArt.set(stamp,faces);
  }
 }
 for(const {pts,ink} of faces)shape(ctx,pts.map(([x,y,z])=>[X(x),Y(y)-z*scale*.49]),ink);
}

export function visibleCemeteryRows(s,eye,seenAt){
 const rows=Array.isArray(s.cemeteryScene)?s.cemeteryScene:cemeteryScene(s,eye);
 return rows.filter(o=>(o.kind==='grave'&&(o.state==='empty'||o.state==='occupied'||o.state==='collapsed'||o.state==='planned'&&o.work>0)||o.kind==='pile')&&
  Number.isFinite(o.x)&&Number.isFinite(o.y)&&Math.hypot(o.x-eye.x,o.y-eye.y)<88&&seenAt(o));
}
export const cemeteryArtCount=o=>o.kind==='pile'?Math.min(10,Math.max(0,Math.floor(Number(o.count)||0))):0;
export function addCemeteryArt(mesh,o,h=0,detail=true){
 // Ground dressing only. One gravesite fits one half-unit terrain hex.
 const {x,y}=o;
 const face=(a,b,c,ink)=>mesh.tri(a,b,c,ink);
 const quad=(a,b,c,d,ink)=>{face(a,b,c,ink);face(a,c,d,ink);};
 if(o.kind==='grave'){
  const rim=[[-.118,-.218],[.118,-.218],[.161,-.162],[.161,.164],[.11,.214],[-.11,.214],[-.161,.164],[-.161,-.163]];
  const high=rim.map(([u,v])=>[x+u,y+v,h+.026]);
  const occupied=o.state==='occupied',collapsed=o.state==='collapsed';
  const lo=rim.map(([u,v],i)=>[x+u*(collapsed?.63:.74)+(collapsed&&i<4?.022:0),y+v*(collapsed?.69:.77),h+(occupied?.066:collapsed?.016:.012)]);
  for(let i=0;i<8;i++){
   const j=(i+1)%8;
   quad(high[i],high[j],lo[j],lo[i],occupied?(i%2?'#79523b':'#8a6044'):collapsed?(i%2?'#563c30':'#77503a'):(i%2?'#73503c':'#9b7050'));
   face([x,y,h+(occupied?.094:.015)],lo[i],lo[j],occupied?(i%2?'#906448':'#a27453'):collapsed?(i%2?'#584034':'#664735'):'#342821');
  }
  if(occupied){
   mesh.box(x,y-.148,h+.055,.057,.052,.365,'#8b633f');
   mesh.box(x,y-.148,h+.270,.195,.051,.057,'#ab8156');
  }else if(collapsed&&detail){
   mesh.box(x+.066,y+.061,h+.02,.095,.055,.019,'#604637',-.7);
   mesh.box(x-.068,y-.054,h+.023,.041,.090,.025,'#7d5845',.52);
  }
  return;
 }
 if(o.kind!=='pile')return;
 const count=cemeteryArtCount(o);
 // Bare earth at zero, otherwise irregular stacks of shrouded silhouettes.
 const corners=[[-.55,-.26],[-.43,-.37],[.43,-.37],[.55,-.26],[.55,.26],[.43,.37],[-.43,.37],[-.55,.26]];
 for(let i=0;i<8;i++){
  const a=corners[i],b=corners[(i+1)%8];
  face([x,y,h+.013],[x+a[0],y+a[1],h+.013],[x+b[0],y+b[1],h+.013],i%2?'#77664e':'#7c6c53');
 }
 if(!count)return;
 if(!detail){
  mesh.box(x,y,h+.025,.91,.63,Math.ceil(count/3)*.112,'#a89a7a',.14);
  return;
 }
 for(let i=0;i<count;i++){
  const level=Math.floor(i/3),slot=i%3,px=x+((i*7%11)-5)*.025,py=y+(slot-1)*.225+((i*5%7)-3)*.014;
  const ang=(i%2?-.21:.16)+(slot-1)*.07,lift=h+.025+level*.123,wide=.9+(i%3)*.047,depth=.207;
  const cs=Math.cos(ang),sn=Math.sin(ang),p=(a,b,k)=>[px+a*cs-b*sn,py+a*sn+b*cs,lift+k];
  // Tapered wrapped shoulder/feet profile. Faceted cloth without texture or custom shaders.
  const bands=[[-.50,.25,.042],[-.38,.79,.087],[-.16,1,.136],[.23,.70,.099],[.50,.23,.045]].map(([a,w,k])=>[
   p(a*wide,-depth*w*.5,.008),p(a*wide,-depth*w*.28,k),p(a*wide,depth*w*.28,k*.95),p(a*wide,depth*w*.5,.008)
  ]);
  const color=(o.type?[['#6d6055','#a68c79','#827267'],['#61584e','#9a806d','#7c6a59'],['#726358','#ac917a','#887468']]:
    [['#9b8f7d','#c3b7a4','#b2a18a'],['#8e8177','#bfb2a3','#ac9a87'],['#a69984','#ccbfab','#b6a68b']])[i%3];
  for(let r=1;r<5;r++){
   const a=bands[r-1],b=bands[r];
   for(let side=0;side<3;side++)quad(a[side],b[side],b[side+1],a[side+1],color[side]);
  }
  quad(...bands[0],'#a59885');
  quad(...bands[4].slice().reverse(),'#978777');
 }
}
function drawClassicCemeteryArt(ctx,X,Y,scale,o){
 const detail=scale>=12,stamp='cemetery/'+o.kind+'/'+(o.kind==='grave'?o.state:cemeteryArtCount(o))+'/'+detail+'/'+Boolean(o.type);
 drawClassicConstructionArt(ctx,u=>X(o.x+u),v=>Y(o.y+v),scale,mesh=>addCemeteryArt(mesh,{...o,x:0,y:0},0,detail),stamp);
}

export function drawSky(ctx,s,c,cam,time,sheltered,relief=false,night=0){
 const w=cam.w,h=cam.h,z=cam.scale;
 if(sheltered&&(cam.fp||z>9))return;
 const alpha=Math.min(.20,c.cloud*.115),fog=Math.min(.32,c.fog*.36)*(1-night*.8),q=Math.floor(time*.69);
 if(alpha>0){ctx.fillStyle='rgba(35,48,73,'+alpha+')';ctx.fillRect(0,0,w,h);}
 if(fog>0){
  const g=ctx.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'rgba(194,217,219,'+fog*.92+')');g.addColorStop(.62,'rgba(152,179,186,'+fog*.50+')');g.addColorStop(1,'rgba(194,217,219,'+fog+')');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 }
 if(!cam.fp&&z<8)return; // Leave the continental chart legible.
 if(c.lightning>.08&&hash(s.seed,c.slot,q,537)>.83){
  const age=time*.69-q;
  if(age<.075){ctx.fillStyle='rgba(220,231,255,'+Math.min(.10,c.lightning*.07)*(1-age/.075)+')';ctx.fillRect(0,0,w,h);}
 }
 if(c.kind==='heatwave'){
  ctx.fillStyle='rgba(211,157,77,.045)';ctx.fillRect(0,0,w,h);
 }
 paintWorldPrecipitation(ctx,s,c,cam,time,relief);
}
// Small subtitles are drawn in the same projection as the source unit, and
// do not expose callers through undiscovered terrain or closed interiors.
export const comboRingHue=Object.freeze({normal:'#ffe1a0',blocked:'#9de1ff',critical:'#ff82a1'});
export function drawComboDots(ctx,x,y,scale,actor,combatTime){
 const c=actor.presentation?.cue??actor.combatCue,clock=actor.presentation?.time??combatTime;
 if(!c?.combo||clock<c.start-.035||clock>=c.impact)return;
 const r=Math.max(2,Math.min(4,scale*.095)),gap=3*r;
 ctx.save();
 for(let i=0;i<c.combo;i++){
  ctx.beginPath();ctx.arc(x+(i-(c.combo-1)/2)*gap,y,r,0,Math.PI*2);ctx.fillStyle='#ffe6ab';ctx.fill();
  ctx.lineWidth=1;ctx.strokeStyle='#1e1813';ctx.stroke();
 }
 ctx.restore();
}
export function drawRallyCall(ctx,x,y,scale,age,kind){
 const size=Math.min(16,Math.max(11,scale*.49));
 ctx.save();ctx.globalAlpha=Math.min(1,Math.max(0,(1-age)*2.8));
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
 ctx.font='700 '+size+'px system-ui,sans-serif';ctx.lineWidth=3;
 ctx.strokeStyle='#241811';
 ctx.fillStyle=kind==='orc'?'#ffc18b':'#ffdfa0';
 const line=kind==='orc'?'To arms!':kind==='muster'?'Muster at the banner!':kind==='watch'?'Watch, to me!':kind==='resident'?'Guards!':'Over here!';
 const rise=Math.min(14,scale*.36)*age;
 ctx.strokeText(line,x,y-rise);ctx.fillText(line,x,y-rise);ctx.restore();
}
export function drawClassicBridge(ctx,{x,y,kind,width,edges,hue,flat},X,Y,z){
 const cx=X(x),cy=Y(y),color=hue??roads[kind];
 // Water is animated separately; redraw the flat crossing above it.
 const r=bridgeJointWidth({x,y,width,edges,flat})*z*.5;
 if(r){
  ctx.fillStyle=color;ctx.beginPath();
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,u=cx+r*Math.cos(a),v=cy+r*Math.sin(a);
   if(i)ctx.lineTo(u,v);else ctx.moveTo(u,v);
  }
  ctx.closePath();ctx.fill();
 }
 for(const e of edges){
  stroke(ctx,cx,cy,X(e.x),Y(e.y),color,Math.max(.7,e.width*z));
  classicRoadStroke(ctx,cx,cy,X(e.x),Y(e.y),e.width,roadFinish(kind,'town'),z,true);
 }
}
const classicSightCache=new WeakMap();
function classicSight(canvas){
 let q=classicSightCache.get(canvas);
 if(!q){q={actors:createSightFades(),props:createSightFades(),carts:createSightFades(),fixtures:createSightFades(),clearance:createCameraClearance(),clearRoofs:new Set()};classicSightCache.set(canvas,q);}
 return q;
}
// Contact follows the currently drawn roof, not an approximate footprint.
export function classicRoofPassesThrough(canvas,s,id){
 const frame=classicSightCache.get(canvas);
 return frame?.roofSeed===s.seed&&frame.roofGen===s.settlementGen&&frame.clearRoofs.has(id);
}
// Redisplay the real sprite silhouette, not the tile behind it.
function constructionRedFlat(ctx,alpha,paint){
 if(!(alpha>.005))return;
 ctx.save();try{
  ctx.globalAlpha*=alpha;
  if('filter' in ctx)ctx.filter='brightness(0) saturate(100%) invert(24%) sepia(98%) saturate(6016%) hue-rotate(351deg) brightness(109%) contrast(110%)';
  else {ctx.shadowColor='#ff2929';ctx.shadowBlur=9;}
  paint();
 }finally{ctx.restore();}
}
export function drawCaptainChevron(ctx,x,y,span=5,alpha=1,number=null){
 ctx.save();ctx.globalAlpha*=alpha;ctx.lineJoin='round';ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(x-span,y+2);ctx.lineTo(x,y-span*.55);ctx.lineTo(x+span,y+2);
 ctx.lineWidth=4.8;ctx.strokeStyle='#251d16';ctx.stroke();
 ctx.lineWidth=2.4;ctx.strokeStyle='#ffe09b';ctx.stroke();
 if(Number.isSafeInteger(number)&&number>0){
  ctx.font='bold '+Math.max(10,Math.round(span*1.66))+'px system-ui';ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.lineWidth=3;ctx.strokeText(String(number),x+span+4,y);ctx.fillStyle='#ffe9af';ctx.fillText(String(number),x+span+4,y);
 }ctx.restore();
}
export function drawRealm(canvas,ctx,s,p,cam,selection,units,time,combatTime=s.time,hudless=false,footsteps=[],pulse=null,construction=null){
 return withBuildingQueries(s,()=>drawClassicRealm(canvas,ctx,s,p,cam,selection,units,time,combatTime,hudless,footsteps,pulse,construction));
}
function drawClassicRealm(canvas,ctx,s,p,cam,selection,units,time,combatTime,hudless,footsteps,pulse,construction){
 if(hinges.size>Object.keys(s.buildings).length+50)hinges.clear();

 const width=cam.w,height=cam.h,z=cam.scale;
 const X=x=>(x-cam.x)*z+width/2,Y=y=>(y-cam.y)*z+height/2;
 const x0=Math.floor(cam.x-width/z/2)-1,x1=Math.ceil(cam.x+width/z/2)+1,y0=Math.floor(cam.y-height/z/2)-1,y1=Math.ceil(cam.y+height/z/2)+1;
 const c=realmClimate(s);
 const heraldry=factionVisuals(s),atlas=drawCachedMap(canvas,ctx,s,p,cam,c,heraldry);
 ctx.save();clipClassicChart(ctx,cam,atlas);
 if(s.fineSnowVersion!==1&&s.snowWater&&cam.scale>=4)drawClassicSettledSnow(ctx,s,p,cam,atlas,X,Y,x0,y0,x1,y1,time);
 drawMovingWater(canvas,ctx,s,p,cam,time,atlas);
 ctx.restore();
 if(footsteps.length){
  ctx.save();
  paintFootSplashes(s,footsteps,q=>q.x>=x0&&q.x<=x1&&q.y>=y0&&q.y<=y1&&fogShown(cam.mist,q.x,q.y,1)&&explored(p,q.x,q.y),
   cam.mist?.mode==='low',
   (a,b,alpha)=>{ctx.globalAlpha=alpha*.67;stroke(ctx,X(a[0]),Y(a[1]),X(b[0]),Y(b[1]),'#d6f7f8',Math.max(.8,z*.037));},
   (a,lift,alpha,size)=>{ctx.globalAlpha=alpha;dot(ctx,X(a[0]),Y(a[1])-lift*z*.6,Math.max(.85,z*size),'#e7fbff');});
  ctx.restore();
 }
 for(const bridge of atlas?.bridges??[])if(bridge.x>x0-bridge.width*.5&&bridge.x<x1+bridge.width*.5&&bridge.y>y0-bridge.width*.5&&bridge.y<y1+bridge.width*.5&&fogShown(cam.mist,bridge.x,bridge.y,2))
  drawClassicBridge(ctx,bridge,X,Y,z);
 if(s.fineSnowVersion===1&&s.fineSnow&&cam.scale>=4){
  ctx.save();clipClassicChart(ctx,cam,atlas);
  drawClassicVoxelSnow(ctx,s,p,cam,atlas,X,Y,x0,y0,x1,y1);
  ctx.restore();
 }
 if(atlas?.falls.length){
  const plants=leafColors[c.index].map((a,i)=>seasonColor(a,leafColors[c.blendTo][i],c.blend));
  atlas.falls=atlas.falls.filter(({node,x,y})=>{
   if(combatTime>=node.fellAt+TREE_FALL_SECONDS)return false;
   if(fogShown(cam.mist,x,y,2))drawFallingTree(ctx,node,X(x),Y(y),z,plants,c.snowCover,combatTime,resourceDesignSeed(node,'fallen'),c);
   return true;
  });
 }
 if(!hudless&&z>=8&&pulse?.sel==='node'&&pulse.id&&explored(p,pulse.x,pulse.y)&&fogShown(cam.mist,pulse.x,pulse.y,2)&&
    (s.realmSight!==1||realmCanSee(s,p,pulse,standingTimber(pulse.kind)?{treeTarget:pulse.id}:undefined))){
  const u=Math.floor(pulse.x),v=Math.floor(pulse.y),node=resourceForInstance(s,pulse.id);
  if(node&&node.kind===pulse.kind)contactPaint(ctx,pulse,pulse,['node'],
   ()=>paintClassicResource(ctx,s,node,u,v,X(pulse.x),Y(pulse.y),cam,c,classicResourceInk(c)));
 }
 if(!hudless&&construction&&z>=8){
  const ink=classicResourceInk(c);
  for(const q of construction.nodes.values()){
   if(s.realmSight===1&&!realmCanSee(s,p,q,standingTimber(q.kind)?{treeTarget:q.key}:undefined))continue;
   const node=resourceNodeAt(s,q.xTile,q.yTile,{grassSlot:q.grassSlot??null});if(!node||node.kind!==q.kind)continue;
   constructionRedFlat(ctx,q.alpha,()=>paintClassicResource(ctx,s,node,q.xTile,q.yTile,X(q.x),Y(q.y),cam,c,ink));
  }
 }
 drawClassicSites(ctx,s,p,cam,atlas,hudless);
 // Pending projects are shown as surveyed stakes, not usable roads.
 if(z>7){
  ctx.fillStyle='#ddab6a87';
  for(const job of Object.values(s.roadJobs))if(job.phase!=='complete'){
   for(const tile of job.tiles.slice(job.i))if(fogShown(cam.mist,tile.x,tile.y,2)&&explored(p,tile.x,tile.y)){
    if(tile===job.tiles[job.i]){
     const phase=constructionVisual(job,s.time);
     drawClassicConstructionArt(ctx,X,Y,z,mesh=>addLinearConstructionArt(mesh,job,tile,0,phase),linearArtStamp(job,tile,phase));
    }
    else if(job.project==='wall'){ctx.setLineDash([z*.18,z*.12]);stroke(ctx,X(tile.a.x),Y(tile.a.y),X(tile.b.x),Y(tile.b.y),'#f0c48ba6',Math.max(1,z*.10));ctx.setLineDash([]);}
    else ctx.fillRect(X(tile.x+.42),Y(tile.y+.42),z*.16,z*.16);
   }
  }
 }
 const inView=o=>o.x>x0&&o.x<x1&&o.y>y0&&o.y<y1&&fogShown(cam.mist,o.x,o.y,2);
 const visible=o=>inView(o)&&chartedWorld(p,o.x,o.y);
 const localActor={...p,...units.get(p.id)};
 if(Number.isFinite(localActor.excavationZ)){
  const z0=localActor.excavationZ+.04,reach=s.fineEarth?.[hexKey(...terrainHex(localActor.x,localActor.y))]?.karst?4.8:1.22;
  for(const {q,r,x,y} of hexesOverRect(localActor.x-reach,localActor.y-reach,localActor.x+reach,localActor.y+reach,TERRAIN_HEX_RADIUS)){
   if(Math.hypot(x-localActor.x,y-localActor.y)>reach||!explored(p,x,y))continue;
   if(excavationSolid(s,x,y,z0))continue;
   const water=excavationWaterLevel(s,q,r,excavationLevel(s,q,r,z0));
   shape(ctx,hexCorners(q,r,TERRAIN_HEX_RADIUS).map(v=>[X(v.x),Y(v.y)]),water!=null?'#315968':'#514638');
   const sh=s.fineEarth?.[hexKey(q,r)]?.subclassShore;if(sh&&z0>=sh.floor&&z0<sh.ceiling){ctx.fillStyle='#88613c';for(const dx of [-.16,.16])ctx.fillRect(X(x+dx)-z*.055,Y(y)-z*.07,z*.11,z*.14);stroke(ctx,X(x-.215),Y(y),X(x+.215),Y(y),'#b28c60',Math.max(1,z*.03));}
  }
 }
 const eye=localActor,stories=new Map(),sight=classicSight(canvas),sightKey=sightViewKey(s,eye),sightOn=s.realmSight===1;
 const seenAt=(o,options)=>visible(o)&&(!sightOn||realmCanSee(s,eye,o,options));
 const fade=(group,objects,allow=seenAt)=>sight[group](sightKey,time/REALM_PLAY_RATE,objects.filter(o=>allow(o)),{instant:!sightOn});
 const showStructure=o=>eye.inside===o.id||realmShowsStructure(eye,o,p)&&inView(o);
 for(const job of Object.values(s.construction??{}))if(showStructure(job)){
  if(z<7){dot(ctx,X(job.x),Y(job.y),Math.max(1.5,z*.16),'#e2b880');continue;}
  const phase=constructionVisual(job,s.time);
  const existing=s.buildings[job.target],stamp=siteArtStamp(job,phase,existing);
  contactPaint(ctx,pulse,job,['project'],()=>drawClassicConstructionArt(ctx,X,Y,z,mesh=>addConstructionArt(mesh,job,0,phase,existing),stamp));
 }
 ctx.globalAlpha=1;
 const visibleActor=o=>{
  if(o.fortWall)return true;
  if(o.houseHeight==null&&!o.inside)return true;
  const b=s.buildings[o.inside];
  if(!b)return !houseLevel(o);
  if(s.roomArchitecture===1||s.directed&&houseSpec(s,b))return stories.get(b.id)===houseLevel(o)&&matchingHouseFloor(eye,o);
  return z>13&&(inRoom(b,eye.x,eye.y)||b.door?.open&&distance(eye,b)<7);
 };
 if(z<9){
  // Cloud layer above the atlas. It never reveals unexplored terrain.
  for(let i=0;i<8;i++){
   const x=(width*(i/8)+time*2.5)%(width+160)-80,y=height*(.1+hash(s.seed,i,1,47)*.75);
   const rad=Math.max(20,80-z*4);
   for(let j=0;j<3;j++){
    const dx=x+(j-1)*width*.046,dy=y+(j-1)*rad*.13;
    const g=ctx.createRadialGradient(dx,dy,1,dx,dy,rad);
    g.addColorStop(0,'#d0e1dd25');g.addColorStop(.57,'#b4c8c51b');g.addColorStop(1,'#b4c8c500');
    ctx.fillStyle=g;ctx.fillRect(dx-rad,dy-rad,rad*2,rad*2);
   }
  }
 }
 for(const m of Object.values(s.walls??{}))if(showStructure({x:m.x,y:m.y,radius:Math.hypot(m.b.x-m.a.x,m.b.y-m.a.y)*.5+(m.stair?1.4:0)})){
  const x=X(m.a.x),y=Y(m.a.y),u=X(m.b.x),v=Y(m.b.y),width=Math.max(2,z*(m.walkable?FORT_WIDTH:m.kind==='stone'?.35:.26));
  if(s.buildings[m.towerId]?.hp>0){
   const mx=X(m.x),my=Y(m.y),box=z*.83;
   ctx.save();ctx.translate(mx,my);ctx.rotate(Math.atan2(m.b.y-m.a.y,m.b.x-m.a.x));
   ctx.fillStyle='#57554f';ctx.fillRect(-box,-box,box*2,box*2);
   ctx.fillStyle='#a5a08d';ctx.fillRect(-box*.84,-box*.84,box*1.68,box*1.68);
   for(const a of [-1,1])for(const b of [-1,1])dot(ctx,a*box*.88,b*box*.88,Math.max(1,z*.13),'#cec2a6');
   ctx.restore();
  }
  if(m.stair){
   const q=fortStair(m),P={x:X(q.foot.x),y:Y(q.foot.y)},Q={x:X(q.lip.x),y:Y(q.lip.y)};
   const dx=Q.x-P.x,dy=Q.y-P.y,len=Math.hypot(dx,dy)||1,ux=dy/len*z*.31,uy=-dx/len*z*.31;
   stroke(ctx,P.x,P.y,Q.x,Q.y,'#7e7462',z*.65);
   for(let i=1;i<=7;i++){const t=i/8,px=P.x+dx*t,py=P.y+dy*t;stroke(ctx,px-ux,py-uy,px+ux,py+uy,'#c0b39a',Math.max(1,z*.034));}
  }
  if(s.buildings[m.towerId]?.hp>0)continue;
  if(m.gate){
   const dx=m.b.x-m.a.x,dy=m.b.y-m.a.y,d=Math.hypot(dx,dy)||1,ox=-dy/d*z*.69,oy=dx/d*z*.69;
   if(m.gate.open&&m.gate.closeAt){
    const theta=(1-Math.min(1,Math.max(0,(s.time-m.gate.closeStart)/(m.gate.closeAt-m.gate.closeStart))))*Math.PI/2;
    const tx=(u-x)*.48*Math.cos(theta),ty=(v-y)*.48*Math.cos(theta);
    stroke(ctx,x,y,x+tx+ox*Math.sin(theta),y+ty+oy*Math.sin(theta),'#a77950',width);
    stroke(ctx,u,v,u-tx+ox*Math.sin(theta),v-ty+oy*Math.sin(theta),'#a77950',width);
   }else if(m.gate.open){
    stroke(ctx,x,y,x+ox,y+oy,'#a77950',width);
    stroke(ctx,u,v,u+ox,v+oy,'#a77950',width);
   }else{
    stroke(ctx,x,y,u,v,'#c6925e',width+z*.11);
    stroke(ctx,x-ox*.18,y-oy*.18,u-ox*.18,v-oy*.18,'#69472f',Math.max(1,z*.075));
   }
   dot(ctx,x,y,width*.65,'#684b38');dot(ctx,u,v,width*.65,'#684b38');
   continue;
  }
  stroke(ctx,x+z*.08,y+z*.10,u+z*.08,v+z*.10,'#151b188c',width+z*.14);
  stroke(ctx,x,y,u,v,m.kind==='stone'?'#555756':'#553a27',width+z*.10);
  stroke(ctx,x,y,u,v,m.kind==='stone'?'#a7a99c':'#af8151',width);
  const deckSurface=gutterDeckSurface(s,m);if(deckSurface.pace<1)stroke(ctx,x,y,u,v,deckSurface.kind==='ice'?'#b9cdd4':deckSurface.kind==='snow'?'#e4e8e3':'#747f80',width*.72);
  if(z>9)for(const q of [0,.5,1])dot(ctx,x+(u-x)*q,y+(v-y)*q,width*.58,m.kind==='stone'?'#bdbaaa':'#795033');
 }
 if(!eye.inside&&z>=6)for(const o of visibleCemeteryRows(s,eye,seenAt))drawClassicCemeteryArt(ctx,X,Y,z,o);
 if(z>=8)for(const prop of warCampObjects(s))if(visible(prop)&&distance(eye,prop)<105)drawYardProp(ctx,prop,X(prop.x),Y(prop.y),z);
 if(z>=8)for(const b of Object.values(s.buildings))if(b.hp>0&&!b.buried&&b.yardClutter&&b.yardClutter.kind!=='handcart'){
  const p=yardPropAt(b);if(visible(p)&&distance(eye,p)<105&&!roadAt(s,Math.floor(p.x),Math.floor(p.y)))drawYardProp(ctx,p,X(p.x),Y(p.y),z);
 }
 if(z>=8)for(const {o:row,alpha} of fade('fixtures',Object.values(s.outdoorFurniture??{})).sort((a,b)=>(a.o.z??0)-(b.o.z??0))){
  const prop=outdoorFurnitureView(row);
  if(!prop)continue;
  ctx.globalAlpha=alpha;
  const paint=()=>{
   if(prop.yardKind)drawYardProp(ctx,{...prop,kind:prop.yardKind},X(prop.x),Y(prop.y),z);
   else{ctx.save();ctx.translate(X(prop.x),Y(prop.y));paintFurnitureFlat(ctx,{...prop,x:0,y:0},z);ctx.restore();}
  };
  contactPaint(ctx,pulse,row,['furniture'],paint);
  if(!hudless)constructionRedFlat(ctx,construction?.props.get(row.id)?.alpha,paint);
 }
 ctx.globalAlpha=1;
 if(z>=8)for(const b of Object.values(s.boats??{}))if(boatSpec(b)&&distance(eye,b)<105&&seenAt(b))contactPaint(ctx,pulse,b,['boat'],()=>drawBoatFlat(ctx,b,X(b.x),Y(b.y),z));
 if(z>=8)for(const {o:cart,alpha,seen} of fade('carts',bodyCartViews(s,units),o=>distance(eye,o)<105&&seenAt(o))){
  ctx.globalAlpha=alpha;
  contactPaint(ctx,pulse,cart,['bodyCart'],()=>drawYardProp(ctx,{...cart,cargoAppearance:seen?bodyCartAppearance(s,cart):undefined},X(cart.x),Y(cart.y),z));
  if(seen&&cart.bodyIds?.length){
   const angle=cart.angle??0;
   for(const [i,id] of cart.bodyIds.entries()){
    const body=s.drops[id];if(!body?.corpse)continue;
    const d=(i-(cart.bodyIds.length-1)/2)*.18,x=cart.x-Math.sin(angle)*d,y=cart.y+Math.cos(angle)*d;
    ellipse(ctx,X(x),Y(y),Math.max(2,z*.27),Math.max(1,z*.11),body.corpse.color??'#665c4b');
   }
  }
 }
 ctx.globalAlpha=1;
 const entranceLabels=[],lightBuildings=[];
 const clearance=sight.clearance;
 sight.clearRoofs.clear();sight.roofSeed=s.seed;sight.roofGen=s.settlementGen;
 clearance.begin(sightViewKey(s,eye),time/REALM_PLAY_RATE);

 for(const b of Object.values(s.buildings).filter(showStructure).sort((a,b)=>a.y-b.y)){
  if(b.fortWall)continue;
  ctx.globalAlpha=1;
  const x=X(b.x),y=Y(b.y),a=units.get(p.id)??p;
  const open=architectureDoorless(b)||b.door?.open||b.door?.hp===0;
  const show=s.roomArchitecture!==1&&z>13&&(open&&distance(a,b)<7||inRoom(b,a.x,a.y));
  if(z>=7&&b.access?.length){
   const [i,j]=b.access[0].split(',').map(Number),d=doorPoint(b),material=b.type==='market'?'#d7c7a6':'#c2a473';
   stroke(ctx,X(d.x),Y(d.y),X(i+.5),Y(j+.5),'#756044',Math.max(1,z*.36));
   stroke(ctx,X(d.x),Y(d.y),X(i+.5),Y(j+.5),material,Math.max(1,z*.26));
  }
  const spec=s.directed&&b.hp>0?houseSpec(s,b):null;
  if(z>=16&&distance(a,b)<20){const sign=entranceSign(b);if(sign)entranceLabels.push(sign);}
  const roomView=roomPresentation(s,b,eye,z);
  // Top-down roofs can only cover the player close to their overhang.
  // The flat terrain layer never occludes actors in Classic 2D.
  const angle=buildingAngle(b),dx=eye.x-b.x,dy=eye.y-b.y,bound=roomBounds(b);
  const u=dx*Math.cos(angle)+dy*Math.sin(angle),v=-dx*Math.sin(angle)+dy*Math.cos(angle);
  const covers=s.roomArchitecture===1&&b.hp>0&&z>=8&&!eye.inside&&
   b.type!=='flag'&&b.type!=='well'&&Math.abs(u)<bound.w+.20&&Math.abs(v)<bound.h+.20;
  ctx.globalAlpha=clearance.building(b.id,covers,eye.inside===b.id);
  if(ctx.globalAlpha<1)sight.clearRoofs.add(b.id);

  const posters=b.type==='tavern'?noticePosterStages(b,s.adventureView):[];
  if(roomView){
   stories.set(b.id,roomView.story);
   const roomDoor=b.type==='tavern'&&roomView.story===1?{...roomView,tavernRoom:(b.tavernRoomView?.own?.room??Object.entries(b.tavernLodging??{}).find(([,q])=>q.actor===eye.id)?.[0])}:roomView;
   floorPlan(ctx,b,x,y,z,time,spec,roomView.story,roomView.mode==='inside'?pulse:null,roomDoor,posters);
  }else if(spec){
   const story=s.roomArchitecture===1?null:houseView(b,eye,z);stories.set(b.id,story);
   if(story===null){if(architectureTent(b))building(ctx,b,x,y,z,spec);else houseRoof(ctx,b,x,y,z,c.snowCover,spec);}
   else floorPlan(ctx,b,x,y,z,time,spec,story,pulse,null,posters);
  }else if(z<7)dot(ctx,x,y,Math.max(2,z*.36),(b.type==='flag'?heraldry.banner(b.id)?.color:null)??roofs[b.type]??architectureStyle(b).tiles);
  else if(s.directed&&b.type!=='flag'&&b.type!=='well'&&b.hp>0){
   if(show)floorPlan(ctx,b,x,y,z,time,null,0,pulse,null,posters);else if(architectureTent(b))building(ctx,b,x,y,z);else houseRoof(ctx,b,x,y,z,c.snowCover,null);
  }else contactPaint(ctx,pulse,b,['building'],()=>building(ctx,b.type==='flag'?{...b,factionColor:heraldry.banner(b.id)?.color}:b,x,y,z));
  if(b.type==='jail'&&b.hp>0&&(stories.get(b.id)!=null||show)){
   ctx.save();ctx.translate(x,y);ctx.rotate(buildingAngle(b));
   for(const c of jailLayout(b)){
    if(c.hi===0)stroke(ctx,c.back*z,0,c.front*z,0,'#736b62',Math.max(2,z*.10));
    const spans=c.closed?[[c.lo,c.hi]]:[[c.lo,c.mid-c.half],[c.mid+c.half,c.hi]];
    for(const [a,v] of spans)stroke(ctx,c.front*z,a*z,c.front*z,v*z,'#4a4c51',Math.max(2,z*.095));
    if(c.closed)dot(ctx,c.front*z,c.mid*z,Math.max(2,z*.09),'#b89852');
   }
   ctx.restore();
  }
  if(z>=8&&b.hp>0){
   lightBuildings.push(b);
   const mount=buildingSconceWorld(b,true);
   if(mount)paintFurnitureFlat(ctx,{...mount,x:X(mount.x)/z,y:Y(mount.y)/z},z);
  }
  if(z>=7&&(stories.get(b.id)??0)===0)drawClassicBuildingDoor(ctx,b,x,y,z,time,pulse);
 }
 if(!hudless&&construction?.ghost){
  const g=construction.ghost,x=X(g.x),y=Y(g.y),spec=houseSpec(s,g);
  ctx.save();ctx.globalAlpha=construction.valid?.42:.24;
  if(['flag','well'].includes(g.type)||architectureTent(g))building(ctx,g,x,y,z,spec);
  else houseRoof(ctx,g,x,y,z,c.snowCover,spec);
  ctx.restore();
 }
 clearance.end();
 ctx.globalAlpha=1;
 for(const sign of entranceLabels)drawEntrancePlaque(ctx,sign,X(sign.x),Y(sign.y),z,-z*.20);
 if(z>=7){
  ctx.save();
  for(const b of Object.values(s.buildings))if(b.hp>0&&b.marketZone)for(const ring of [b.marketZone.points??[],...(b.marketZone.holes??[])])for(const [i,a] of ring.entries()){
   if(!visible(a))continue;
   const next=ring[(i+1)%ring.length];
   if(visible(next))stroke(ctx,X(a.x),Y(a.y),X(next.x),Y(next.y),'#e9b46b65',1);
   if(!b.marketZone.contour||i%4===0)drawMarchPennant(ctx,X(a.x),Y(a.y),z*.65);
  }
  for(const a of [...playerStallMarks(s),...Object.values(s.people).filter(n=>n.hp>0&&n.civicStall?.phase==='open'&&!n.civicStall.counter).map(n=>n.civicStall)])if(showStructure(a)){
   building(ctx,{type:'tent',radius:.65,hp:1},X(a.x),Y(a.y),z);
   dot(ctx,X(a.x)+z*.37,Y(a.y)+z*.19,Math.max(2,z*.14),'#dba86b');
  }
  ctx.restore();
 }
 if(z>=6)for(const t of (Array.isArray(s.subclassTrapRows)?s.subclassTrapRows:realmSubclassTrapView(s,eye)))if((!eye.inside||['collapseRubble','redrawGrid','marginPocket','deadZone'].includes(t.kind)&&t.inside===eye.inside)&&seenAt(t))drawClassicSubclassTrap(ctx,t,X,Y,z);
 if(z>=6)for(const d of (Array.isArray(s.subclassGlassDropRows)?s.subclassGlassDropRows:realmSubclassGlassDropView(s,eye)))if(seenAt(d))drawGlassChandelier(ctx,d,X,Y,z);
 for(const o of Object.values(s.foes))
  if(o.dead&&Number.isFinite(o.absorbedAt)&&s.time-o.absorbedAt<3&&seenAt(o)&&visibleActor(o))
   ellipse(ctx,X(o.x),Y(o.y),Math.max(2,z*.34),Math.max(1,z*.19),'#596848');
 for(const {o:d,alpha,seen} of fade('props',Object.values(s.drops),o=>corpseOnGround(o)&&visibleActor(o)&&seenAt(o))){
  ctx.globalAlpha=alpha;
  contactPaint(ctx,seen?pulse:null,d,[d.corpse?'corpse':'drop'],()=>{
  if(d.corpse){
   const c=d.corpse,col=c.color??'#806b59';
   ctx.save();ctx.translate(X(d.x),Y(d.y));ctx.rotate(c.angle??0);
   if(c.livestock){const q=(c.shape==='chicken'?.53:['horse','cattle'].includes(c.shape)?1.22:1)*(c.juvenile?.69:1);ctx.scale(q,q);}
   ellipse(ctx,0,0,Math.max(2,z*.52),Math.max(1,z*.26),'#303224');
   ellipse(ctx,0,0,Math.max(2,z*.41),Math.max(1,z*.195),col);
   if(c.shape!=='ooze'){
    const limbs=c.shape==='spider'?4:c.shape==='chicken'?1:2;
    for(const sign of [-1,1])for(let j=0;j<limbs;j++)stroke(ctx,(j-(limbs-1)/2)*z*.18,sign*z*.12,(j-(limbs-1)/2)*z*.22,sign*z*.28,'#4e4838',Math.max(1,z*.054));
    if(c.shape!=='person'||!c.decapitated)ellipse(ctx,z*.38,0,Math.max(1,z*.155),Math.max(1,z*.108),c.shape==='person'?'#8c895c':col);
    if(c.livestock&&['goat','cattle'].includes(c.shape))for(const sign of [-1,1])stroke(ctx,z*.40,sign*z*.06,z*.42,sign*z*.18,'#decaa7',Math.max(1,z*.035));
    if(c.livestock&&c.shape==='chicken')ellipse(ctx,z*.55,0,Math.max(1,z*.09),Math.max(1,z*.047),'#d6ad58');
   }
   ctx.restore();return;
  }

  if(!d.reserved&&!d.carryPack&&(d.pack?.emptyBucket>0||d.pack?.water>0)&&Object.keys(d.pack).length===1){
   const x=X(d.x),y=Y(d.y),a=Math.max(2.5,z*.18);
   ellipse(ctx,x,y+a*.22,a,a*.58,'#735137');
   ellipse(ctx,x,y-a*.19,a*.90,a*.62,'#b88454');
   ellipse(ctx,x,y-a*.22,a*.70,a*.44,d.pack.water>0?'#68aeb7':'#413023');
   stroke(ctx,x-a*.69,y-a*.08,x+a*.69,y-a*.08,'#766b5b',Math.max(1,a*.18));return;
  }
  const written=(d.modularDropView??d.modularDrop?.value)?.kind==='spellCard';
  if(written||d.pack?.blankSpellCard>0&&Object.keys(d.pack).length===1){
   const x=X(d.x),y=Y(d.y),w=Math.max(3,z*.13),h=Math.max(2,z*.09);
   ctx.fillStyle='#dac18c';ctx.fillRect(x-w/2,y-h/2,w,h);
   if(written){ctx.fillStyle='#71523b';ctx.fillRect(x-w*.3,y-h*.10,w*.6,Math.max(1,h*.10));}
   return;
  }
  if(d.classSupplyParcel){drawSupplyParcel(ctx,X(d.x),Y(d.y),z);return;}
  const prop=!d.reserved&&!d.carryPack&&classPropInBag(d.pack);if(prop){drawClassicGear(ctx,prop,X(d.x),Y(d.y),z,.43,0,0,.04,{axis:prop==='classHubcap'?[0,0,1]:[.9,.43,0]});return;}
  if(d.glassShard&&d.pack?.glass>0){drawGlassShards(ctx,d,X,Y,z);return;}
  if(d.iceBlock){drawClassicIceBlock(ctx,X(d.x),Y(d.y),Math.max(2.8,z*.22));return;}
  const raw=classicRichArt(z,cam.mist?.mode==='low',true)&&!d.reserved&&resourceBundle(d.pack);
  if(raw&&drawResourceSprite(ctx,'bundle',X(d.x),Y(d.y),z,hash(s.seed,Math.floor(d.x),Math.floor(d.y),901),{},null,true,null,raw))return;
  if(d.carryPack){
   const k=d.carryPack.kind,x=X(d.x),y=Y(d.y),r=Math.max(3,z*(k==='backpack'?.33:k==='bag'?.27:.22));
   ellipse(ctx,x,y+r*.18,r,r*.43,'#38291880');
   ellipse(ctx,x,y-r*.14,r*.91,r*.64,k==='backpack'?'#856047':k==='bag'?'#af8257':'#c7ad80');
   stroke(ctx,x-r*.33,y-r*.56,x+r*.27,y-r*.57,'#704d35',Math.max(1,r*.19));return;
  }
  ellipse(ctx,X(d.x),Y(d.y),Math.max(2,z*.18),Math.max(1,z*.10),d.reserved?'#bca37c':'#e6c38c');
  });
 }
 ctx.globalAlpha=1;
 for(const g of Object.values(s.ballistae))if(seenAt(g)){
  const x=X(g.x),y=Y(g.y);stroke(ctx,x-z*.26,y,x+z*.26,y,'#402c25',Math.max(2,z*.12));stroke(ctx,x,y-z*.33,x,y+z*.27,'#c39052',Math.max(2,z*.10));
 }
 const carriers=constructionCarriers(s),rescueLabels=[],soulLabels=[],souls=[],channels=[],captainLabels=[];
 const source=[];
 for(const raw of [...Object.values(s.people),...Object.values(s.foes).filter(n=>!n.dead),...Object.values(s.players),...elementalGolemActors(s),...livestockAnimals(s),...soulSceneActors(s,eye)]){
  if(!soulGhostVisible(eye,raw)||!fogShown(cam.mist,raw.x,raw.y,4))continue;
  const pose=units.get(raw.id),point=!pose?raw:Object.hasOwn(pose,'x')&&Object.hasOwn(pose,'y')?pose:{...raw,...pose};
  if(!visible(point))continue;
  const o={...raw,...pose};if(o.id===p.id||visibleActor(o)&&realmSneakVisible(s,eye,o))source.push(o);
 }
 const ents=sight.actors(sightKey,time/REALM_PLAY_RATE,source.filter(o=>o.id!==p.id),{instant:s.realmSight!==1});
 if(sightOn&&canvas.dataset){
  canvas.dataset.sightActors=String(ents.filter(v=>v.seen).length);
  canvas.dataset.sightFading=String(ents.filter(v=>!v.seen||v.alpha<.995).length);
 }
 const own=source.find(o=>o.id===p.id);if(own)ents.push({o:own,alpha:1,seen:true});
 ents.sort((a,b)=>a.o.y-b.o.y);
 if(z>=9&&ents.some(row=>row.seen&&(row.o.campLeash||row.o.civicLeash)))
  for(const pair of livestockLeashPairs(ents))drawClassicLivestockLeash(ctx,pair,X,Y,z);
 for(const {o,alpha,seen} of ents){
  if(o.animal){ctx.globalAlpha=alpha;const x=X(o.x),y=Y(o.y);contactPaint(ctx,seen?pulse:null,o,['livestock'],()=>drawClassicLivestock(ctx,o,x,y,z,time/REALM_PLAY_RATE));ctx.globalAlpha=1;continue;}
  if(seen&&z>=8&&channelVisualKind(o)&&!(o.bridgeUnder&&roadSurfaceHeight(s,o.x,o.y)!==null))channels.push({o,alpha});
  if(soulSpectral(o)){souls.push({...o,fadeAlpha:alpha});continue;}
  o.sneaking=realmSneaking(s,o);
  if(o.bridgeUnder&&roadSurfaceHeight(s,o.x,o.y)!==null)continue;
  const mounted=Boolean(o.livestockMount&&s.husbandry?.animals?.[o.livestockMount]?.rider===o.role);
  const rise=o.elementalRise,air=rise?.to>s.time&&rise.from<=s.time?z*rise.height*Math.sin(Math.PI*(s.time-rise.from)/Math.max(.001,rise.to-rise.from)):0;
  const x=X(o.x),y=Y(o.y)-(mounted?z*.55:o.chassisRide?z*Math.min(1.0,o.chassisLift??0):0)-air-z*(o.boatId?0:shallowWaterLift(s,o)+realmSwimLift(s,o)-realmSiltDepth(s,o))-z*Math.max(0,Math.min(8,o.subclassRopeLift??0))-z*Math.max(0,Math.min(3,o.subclassWingLift??0)), color=o.creature?'#ad554c':o===p||o.role===p.role?'#f2c47d':o.role||o.party?'#7ed3bd':o.unit||o.watch?'#8caccd':'#bc9c86';
  ctx.globalAlpha=alpha*(o.ghost?.42:1);
  const uniform=heraldry.actor(o)?.color??color,shown=seen?(realmSwimLift(s,o)>0?{...o,subclassSwimPose:true}:o):withoutActorWork(o);
  contactPaint(ctx,seen?pulse:null,o,[o.rescue?'rescue':o.role?'partner':o.creature?'enemy':'person'],()=>{
   if(o.golemId&&o.classIllusion!=='mirror'&&z>=7)drawClassicGolem(ctx,o,x,y,z,time/REALM_PLAY_RATE);else if(z>=10)drawClassicActor(ctx,o.role?{...shown,packPose:realmPackPose(s,o),...(uniform!==color?{factionColor:uniform}:null)}:uniform!==color?{...shown,factionColor:uniform}:shown,x,y,z,uniform,combatTime,s.seed);else dot(ctx,x,y,Math.max(o.role?3:2,z*.26)*(o.subclassBodyScale===.65?.65:1),uniform);
  });
  if(seen&&z>=8&&z<10&&!o.ghost){const torch=visiblePortableLight(s,o);if(torch)drawPortableLightModel(ctx,o,x,y,z,torch);}
  if(!seen){ctx.globalAlpha=1;continue;}
  if(o.boatCarry&&boatSpec({kind:o.boatCarry})){for(const sign of [-1,1])stroke(ctx,x+sign*z*.16,y-z*.08,x+sign*z*.25,y-z*.83,'#c09a77',Math.max(1,z*.07));drawBoatFlat(ctx,{kind:o.boatCarry,angle:Math.atan2(o.aimY??0,o.aimX??1)+Math.PI*.5},x,y-z*.9,z);}
  const held=corpseOnActor(s,o);
  if(held&&z>=8){
   const d=corpseCarryPose(held,o);
   ellipse(ctx,X(d.x),Y(d.y)-z*.22,Math.max(2,z*.40),Math.max(1,z*.13),d.corpse.color??'#665c4b');
  }
  if(z>=10&&o.hp>0&&!(o.role>=2)&&!o.workCargo&&carriers.has(o.id)){ctx.fillStyle='#c59b61';ctx.fillRect(x-z*.12,y-z*.02,z*.24,z*.15);}
  ctx.globalAlpha=1;
  if(!hudless&&o.id===eye.id)drawComboDots(ctx,x,y-Math.max(18,z*.66),z,o,combatTime);
  if(!hudless&&cam.captainIds?.has(o.id)&&o.hp>0&&!o.rescue&&!o.bed&&!o.ghost){
   const height=z>=10?humanVisual(o,s.seed).visual.height*foundationBodyScale(o)*(o.sneaking?.8:1):.68;
   captainLabels.push({id:o.id,x,y:y-Math.max(9,z*.57*height+5),alpha});
  }
  if(!hudless&&o.soulVessel&&z>=13)soulLabels.push({x,y,o});
  if(!hudless&&o.rescue&&z>=8&&o.rescue.state!=='carried'){
   const timer=downedCountdown(o,eye);
   if(timer)rescueLabels.push({x:x-(o.face??1)*z*.24,y:y-Math.max(19,z*.89),timer});
   else label(ctx,o.rescue.state==='downed'?'✚':'+',x,y-z*.58,Math.max(12,Math.min(18,z*.62)),o.rescue.state==='downed'?'#f1887e':'#a2e1bc');
  }
  if(o.hp>0&&z>=8&&isWildPackAlpha(s,o))for(let i=0;i<4;i++){
   const spin=time*2+i*Math.PI/2;
   dot(ctx,x+Math.cos(spin)*z*.46,y-z*(.40+(1+Math.sin(spin*1.5))*.16),Math.max(1,z*.053),i%2?'#edc47e':'#fff0ad');
  }
  if(!hudless&&o.advisor&&o.hp>0&&!o.bed&&z>=7)label(ctx,'◆',x,y-z*.84,Math.max(11,Math.min(z*.56,18)),'#83e8e6');
  if(!hudless&&(o.role||o.creature)&&z>19)label(ctx,o.role===p.role?(o.ghost?'YOU · GHOST':'YOU'):o.role?(o.name??'Wayfarer')+(o.ghost?' · GHOST':''):hostileRankLabel(o),x,y-z*.48*Math.max(1,(hostileBodyArt(o)?.height??1)/1.13),Math.max(10,Math.min(z*.40,14)),color);
  if(o.task?.kind==='caravan'&&z>6){
   ctx.fillStyle='#895733';ctx.fillRect(x+z*.25,y+z*.1,z*.56,z*.33);dot(ctx,x+z*.38,y+z*.43,z*.14,'#4d3a30');dot(ctx,x+z*.75,y+z*.43,z*.14,'#4d3a30');
  }
 }
 drawSky(ctx,s,c,cam,time,!!eye.inside);
 const darkness=effectiveRealmDarkness(realmNightShade(s,combatTime),cam,!!eye.inside,!eye.inside&&Number.isFinite(eye.excavationZ));
 const magicRows=[...(s.elementalCues??[]).slice().reverse(),...(s.elementalEffectRows??realmElementalEffects(s,eye))];
 const channelWeather=visibleChannelAtmospheres(s,eye,units,realmElementalChannelVisual,
  actor=>visibleActor(actor)&&visible(actor)&&(actor.id===eye.id||realmSneakVisible(s,eye,actor)),
  (x,y)=>chartedWorld(p,x,y)&&fogShown(cam.mist,x,y,2),time/REALM_PLAY_RATE,cam.handheld||cam.mist?.mode==='low');
 for(const row of channelWeather)row.shadow=true;
 if(channelWeather.length)magicRows.unshift(...channelWeather);
 const lights=realmLights(s,p,eye,cam,units,time,darkness,lightBuildings,magicRows,combatTime);
 if(darkness>.02)paintRealmLightMap(ctx,canvas.ownerDocument??globalThis.document,cam,darkness,lights);
 ctx.save();clipClassicChart(ctx,cam,atlas);paintRealmSpellHighlights(ctx,cam,lights,false,darkness);ctx.restore();
 if(z>=8)for(const q of lights){
  if(q.magic)continue;
  // The small hot core sits on the fixture, above the diffuse light map.
  const tint=q.rgb.map(v=>Math.round(v*255));
  dot(ctx,X(q.x),Y(q.y),Math.max(1.2,z*.066),'rgb('+tint.join(',')+')');
 }
 for(const o of souls){
  const x=X(o.x),y=Y(o.y);ctx.save();ctx.globalAlpha=o.fadeAlpha??1;drawClassicSoul(ctx,o,x,y,z,time);ctx.restore();
  if(!hudless&&o.id===eye.id&&z>=13)label(ctx,'YOU · GHOST',x,y-z*.91,Math.max(9,Math.min(z*.36,13)),soulHue(o));
 }
 for(const {o,alpha} of channels)drawClassicChannel(ctx,o,X(o.x),Y(o.y),z,time,alpha);
 for(const {x,y,o} of soulLabels)label(ctx,soulVesselLabel(o),x,y-z*.58,Math.max(9,Math.min(z*.37,13)),'#e7d1a7');
 for(const {x,y,timer} of rescueLabels)drawDownedCountdown(ctx,x,y,z,timer);
 if(!eye.inside)for(const a of marchBanners(s,units))if(visible(a))drawMarchPennant(ctx,X(a.x),Y(a.y),z);
 if(!hudless&&selection?.x!=null&&visible(selection)){
  const x=X(selection.x),y=Y(selection.y);
  ctx.strokeStyle='#ffda94';ctx.lineWidth=2;ctx.beginPath();
  if(selection.sel==='ground'){
   hexCorners(...terrainHex(selection.x,selection.y),TERRAIN_HEX_RADIUS).forEach((v,i)=>i?ctx.lineTo(X(v.x),Y(v.y)):ctx.moveTo(X(v.x),Y(v.y)));
   ctx.closePath();
  }else ctx.arc(x,y,Math.max(7,z*.63),0,Math.PI*2);
  ctx.stroke();
 }
 const drawMissile=(x,y,vx,vy,magic,spit,spellVisual,lift=0,slope=0)=>{
  if(!visible({x,y}))return;
  const px=X(x),py=Y(y)-z*lift*.68,ink=magic?spellProjectileInk(spellVisual):null,shade=ink?.[0]??'#f5db9d';
  if(spit){
   const c=spit==='blue'?'#76ceff':'#ff9d48';
   stroke(ctx,px,py,px-z*vx*.34,py-z*vy*.34,c,Math.max(1.5,z*.078));
   dot(ctx,px,py,Math.max(2,z*.12),c);dot(ctx,px-z*.035,py-z*.035,Math.max(1,z*.052),'#fff3ca');return;
  }
  stroke(ctx,px,py,px-z*vx*(magic?.72:.48),py-z*(vy-slope*.68)*(magic?.72:.48),shade,Math.max(1.4,z*(magic?.077:.044)));
  if(magic){dot(ctx,px,py,Math.max(2,z*(spellVisual==='lance'?.095:.14)),shade+'ab');dot(ctx,px,py,Math.max(1.5,z*.08),ink[1]);}
 };
 for(const shot of s.shots??[]){
  if(!visibleActor(shot))continue;
  if(shot.free){
   if(combatTime<shot.born)continue;
   const age=combatTime-shot.born,travel=age*shot.speed;
   if(shot.flight){
    const at=shot.travel??0,extra=Math.min(shot.left,.30,Math.max(0,travel-at)),d=at+extra,x=shot.x+shot.vx*extra,y=shot.y+shot.vy*extra;
    const prop=shot.thrownKind==='furn_basket'?'furn_basket':classPropKind(shot.thrownKind),height=Math.max(0,realmProjectileHeight(shot,d)-groundHeight(s,x,y)),slope=realmProjectileSlope(shot,d);
    if(prop){drawClassicGear(ctx,prop,X(x),Y(y)-height*z*.68,z,Math.atan2(shot.vy,shot.vx)+(prop==='classHubcap'?combatTime*18:0),0,0,0,{axis:prop==='classHubcap'?[0,0,1]:[shot.vx,shot.vy,slope]});continue;}
    drawMissile(x,y,shot.vx,shot.vy,false,null,null,height,slope);continue;
   }
   const max=Math.hypot(shot.x-shot.x0,shot.y-shot.y0)+Math.min(shot.left,shot.speed*.2),d=Math.min(travel,max);
   drawMissile(shot.x0+shot.vx*d,shot.y0+shot.vy*d,shot.vx,shot.vy,shot.w.line==='magic',shot.w.spit,shot.w.spellVisual);
  }else if(visible(shot))dot(ctx,X(shot.x),Y(shot.y),Math.max(1.5,z*.085),shot.w.line==='magic'?'#a3fdf2':'#f5d88e');
 }
 for(const parcel of realmSubclassSupplyView(s,eye))if(visibleActor(parcel)&&visible(parcel)){if(parcel.kind==='liveOrb'||parcel.kind==='jamPin')drawClassicGear(ctx,parcel.kind==='jamPin'?'classClothespin':'classVolatileOrb',X(parcel.x),Y(parcel.y)-parcel.height*z*.68,z,0,0,0,.04);else drawSupplyParcel(ctx,X(parcel.x),Y(parcel.y),z,parcel.height);}

 let localAirChannel=false;
 const glows=[];
 for(const raw of Object.values(s.players)){
  if(raw.hp<=0||raw.offline||raw.dead||raw.ghost||raw.soulForm||raw.rescue)continue;
  const pose=units.get(raw.id),remote=raw.elementalVisual,actor=pose?{...raw,...pose}:raw;
  if(raw.id!==eye.id&&!realmSneakVisible(s,eye,actor))continue;
  if(!remote&&!raw.elementalChannel&&!raw.elementalGlow)continue;
  const eff=remote&&pose?{...remote,origin:{...remote.origin,x:pose.x,y:pose.y}}:
   remote??realmElementalChannelVisual(s,actor);
  const light=realmManaLight(s,actor,eff);
  if(light)glows.push({...actor,x:actor.x+.71*light.dir.x,y:actor.y+.71*light.dir.y,height:.86,
   radius:Math.min(.93,.25+.09*light.tier),color:'#fff3c8',
   mode:'orb',width:.31,age:light.seconds,opacity:light.strength});
  if(!eff||eff.light||!Number.isFinite(eff.origin?.x+eff.origin?.y)||!Number.isFinite(eff.dir?.x+eff.dir?.y))continue;
  const rows=elementalChannelRows(eff,actor);
  if(actor.id===eye.id&&rows.some(r=>r.element==='A'))localAirChannel=true;
  if(rows.length)magicRows.unshift(...rows);
  if(eff.kind==='golem'&&eff.golemId){const spot=elementalGolemPoint(eff),model=spot&&elementalGolemProjection(eff,{golemId:eff.golemId,upgrades:eff.upgrades},spot.x,spot.y);if(model)glows.push(model);}
 }
 for(const g of glows)if(!g.golemId)magicRows.push(g);
 if(!localAirChannel&&(z>=9)){const ambient=elementalAmbientAirRow(eye);if(ambient)magicRows.push(ambient);}
 for(const g of glows)if(g.golemId&&visibleActor(g)&&visible(g)){ctx.save();ctx.globalAlpha=.62;drawClassicGolem(ctx,g,X(g.x),Y(g.y),z,time/REALM_PLAY_RATE);ctx.restore();}
 drawElementalEffects(ctx,magicRows,(x,y,h,row)=>({x:X(x),y:Y(y)-(Number.isFinite(row?.z)?Math.max(h,row.z-groundHeight(s,x,y)):h)*z*.68,pixelScale:z}),s.time,
  {filter:row=>visibleActor(row)&&visible(row),clockScale:REALM_PLAY_RATE,motionTime:time/REALM_PLAY_RATE,low:cam.handheld||cam.mist?.mode==='low'||z<13,pixelCap:{w:width,h:height},
   pointVisible:(x,y)=>chartedWorld(p,x,y)&&fogShown(cam.mist,x,y,2),sourceVisible:o=>visibleActor(o)&&seenAt(o)});
 let castBudget=z>=8?12:0;
 for(const f of s.fx){
  if(f.k==='treeFall')continue; // Audio-only, never a combat ring.
  if(!visibleActor(f))continue;
  if(f.k==='abilityVisual'){
   if(castBudget>0&&impactSpace(f,eye)&&(!f.ghostRole||f.ghostRole===p.role||p.role===2)&&visible(f)){
    const room=f.inside?s.buildings[f.inside]:null;
    if(drawAbilityFx(ctx,f,combatTime,(x,y,h)=>({x:X(x),y:Y(y)-h*z*.68,pixelScale:z}),
       (x,y)=>(!room||inRoom(room,x,y))&&visible({x,y}),{low:cam.mist?.mode==='low'||z<17,scale:z}))castBudget--;
   }
   continue;
  }
  if(f.k==='trace'){
   if(combatTime>=f.born&&combatTime<=f.t+.065){
    const n=Math.max(.01,Math.hypot(f.tx-f.x,f.ty-f.y)),t=Math.max(0,Math.min(1,(combatTime-f.born)/Math.max(.13,f.t-f.born)));
    const x=f.x+(f.tx-f.x)*t,y=f.y+(f.ty-f.y)*t;
    if(f.siege){
     if(visible({x,y})){
      const lift=(f.flight?Math.max(0,realmProjectileHeight(f,n*t)-groundHeight(s,x,y)):4*t*(1-t)*(f.arc??.8))*z*.63;
      ellipse(ctx,X(x),Y(y),z*.11,z*.065,'#241c18a2');
      dot(ctx,X(x),Y(y)-lift,Math.max(2,z*.09), '#d4c8a7');
     }
    }else drawMissile(x,y,(f.tx-f.x)/n,(f.ty-f.y)/n,f.line==='magic',f.spit,f.spellVisual,f.flight?Math.max(0,realmProjectileHeight(f,n*t)-groundHeight(s,x,y)):0,realmProjectileSlope(f,n*t));
   }
   continue;
  }
  if(f.k==='rally'||f.k==='townAlarm'||f.k==='watchMuster'||f.k==='townBell'){
   const age=(combatTime-f.t)/.68;
   if(!hudless&&z>=7&&age>=0&&age<1&&impactSpace(f,eye)&&visible(f))drawRallyCall(ctx,X(f.x),Y(f.y)-z*1.09,z,age,f.contact);
   continue;
  }
   if(f.contact==='backstab'&&s.realmSight===1&&!realmCanSee(s,eye,{...f,x:f.tx,y:f.ty}))continue;
  if(!visible({x:f.tx,y:f.ty})||combatTime<f.t||combatTime>f.t+.48)continue;
  if(['heal','ward','strike','block','break','burst','whiff','gather','melee','ranged','magic'].includes(f.k)){
   if(f.damageRing){
    const age=(combatTime-f.t)/.30;
    if(age>=0&&age<1){
     ctx.globalAlpha=(1-age)*.84;ctx.lineWidth=Math.max(1,z*.032);ctx.strokeStyle=comboRingHue[f.damageRing];
     ctx.beginPath();ctx.arc(X(f.tx),Y(f.ty),Math.max(2,z*(.075+age*.46)),0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
    }
    continue;
   }
   const life=Math.max(0,Math.min(1,(combatTime-f.t)*2.5)),hue=f.contact==='backstab'?'#ffb3c3':{heal:'#9fecba',ward:'#a597fc',strike:'#e9d0a2',block:'#d2eaf0',break:'#dfafb2',burst:'#ff9057',whiff:'#d5d2c1',gather:'#bed29d',melee:'#e9d0a2',ranged:'#efdb9b',magic:'#9deae6'}[f.k];
   ctx.globalAlpha=Math.max(.02,1-life);ctx.strokeStyle=hue;ctx.lineWidth=Math.max(1,z*.06);
   ctx.beginPath();ctx.arc(X(f.tx),Y(f.ty),Math.max(2,z*(.2+life*(f.k==='burst'?1.0:f.contact==='backstab'?.78:.48))),0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
  }else stroke(ctx,X(f.x),Y(f.y),X(f.tx),Y(f.ty),f.k==='magic'?'#83f9df':f.k==='ranged'?'#f1d088':'#f6a493',Math.max(1,z*.05));
 }
 drawClassicMist(ctx,cam,atlas,time,darkness);
 if(!hudless)drawSubclassScoutRows(ctx,Array.isArray(s.subclassScoutRows)?s.subclassScoutRows:realmSubclassScoutView(s,eye),(x,y)=>({x:X(x),y:Y(y)}),cam,eye);
 for(const badge of captainLabels)drawCaptainChevron(ctx,badge.x,badge.y,Math.max(4,Math.min(7,z*.25)),badge.alpha,cam.captainIds?.get(badge.id));
}
