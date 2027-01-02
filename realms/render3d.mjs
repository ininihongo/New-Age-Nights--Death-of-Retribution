import {stageIndexedFaces,createGpuPackedStream} from './mesh-kernel.mjs';
import {volumetricTerrainActive,volumetricSmoothPatch,volumetricField,withVolumeRenderQueries} from './world.mjs';
import {boatSpec,actorBoat,boatDeckZ,boatActorLift} from './boats.mjs';
import {drawBoatMesh} from './boat-art.mjs';
import {grassHabitat,grassModelDetail,woodlandCoverAt,woodlandPlantDetail,addWoodlandPlant,foliageVisible,foliageCacheRadii} from './resource-art.mjs';
import {createBodyMotion} from './body-motion.mjs';
import {gutterDeckSurface} from './subclass-gutter.mjs';
import {realmSwimLift,realmSiltDepth} from './subclass-respiration.mjs';
import {shallowWaterLift} from './subclass-piling.mjs';
import {addSupplyParcelModel} from './subclass-supply-art.mjs';
import {addGlassChandelier,addGlassShards} from './subclass-glass-art.mjs';
import {drawSubclassScoutRows} from './subclass-scout-art.mjs';
import {addReliefSubclassTrap} from './subclass-trap-art.mjs';
import {sigil,missile} from './frontier-art.mjs';
// A purely visual assembly. Legacy saves and untimed fixtures start complete.
export function deploymentStage(o,time){
 const elapsed=time-o.deployedAt;
 return !Number.isFinite(elapsed)||elapsed>=.6?100:elapsed<.2?25:elapsed<.4?50:75;
}
import {addWayfarerClaimLot} from './wayfarer-claims.mjs';
import {groundHeight,roadSurfaceHeight} from './world.mjs';
import {paintWayfarerBridge,wayfarerWorkedTrailFinish} from './wayfarer-road-art.mjs';
import {addBridgeFacing,addFittedLinearSite,addFittedWall,linearStage,wallProfile} from './fitted-linear-art.mjs';
import {addCampWork,addFittedFence,addFittedGrave,addFittedStall,addPenTroughWork,fencedWorldFeature,worldFeatureStage} from './fitted-world-features.mjs';
import {civicPenConstructionRows} from './settlement-livestock-zone.mjs';
import {loadWayfarerCharacters,wayfarerCharactersReady} from './wayfarer-character.mjs';
import {cartCargoStamp} from './cart-cargo-art.mjs';
import {livestockAnimals} from './husbandry.mjs';
import {saddleHeight,addReliefLivestock,livestockLeashPairs,addReliefLivestockLeash} from './husbandry-art.mjs';
import {drawElementalEffects,elementalChannelRows,elementalAmbientAirRow,visibleChannelAtmospheres,strongestChannelAtmosphere} from './elemental-effects.mjs';
import {elementalGolemActors,drawClassicGolem,addReliefGolem,elementalGolemProjection,elementalGolemPoint} from './elemental-golems.mjs';
import {realmElementalChannelVisual,realmElementalEffects,realmProjectileHeight,realmProjectileSlope,realmSubclassTrapView,realmSubclassScoutView,realmSubclassGlassDropView,realmSubclassSupplyView} from './sim.mjs';
import {constructionVisual,addConstructionArt,addLinearConstructionArt,linearConstructionEndpoints,siteArtStamp,linearArtStamp} from './construction-art.mjs';
import {addWayfarerConstruction,buildingConstructionVisual} from './wayfarer-construction.mjs';
import {playerStallMarks} from './player-stalls.mjs';
import {buildingBlocksCamera,objectBlocksCamera,roomWallWindow,splitRoomWall,roomWallContactBounds,terrainBlocksCamera,terrainCameraCoverage,createCameraClearance,CAMERA_CLEAR_RADIUS} from './camera-clearance.mjs';
import {workedRoadHex} from './worked-road.mjs';
import {standingTimber,rootedTimber} from './wildwood.mjs';
import {GROUND_BUMP_PERIOD,installGroundBump} from './ground-bump.mjs';
import {fineSnowSurface,fineSnowUnits} from './world.mjs';
import {fineSnowRelief} from './terrain3d.mjs';
import {chartedHex,chartedWorld,chartedHexesInSquare,settledSnowHexes} from './exploration-hex.mjs';
import {resourceDesignSeed} from './resource-designs.mjs';
import {appendContact,brightenContact,contactMatches,renderedBounds,rayMeshContact} from './object-contact.mjs';
import {FORT_DECK,FORT_WIDTH,FORT_STAIR_RUN,FORT_STAIR_WIDTH,fortStair,fortWallBasis,nearbyFortWalls} from './fortifications.mjs';
import {withoutActorWork} from './work-visual.mjs';
import {fineWaterParentCells,fineWaterView} from './fine-water.mjs';
import {fineOceanCrest,fineWaterRelief} from './terrain3d.mjs';
import {fineTerrainActive,fineHexSurface} from './world.mjs';
import {fineTerrainFacets,excavationFaces} from './terrain3d.mjs';
import {createSightFades,sightViewKey} from './sight-fades.mjs';
import {territoryAt,territoryCells} from './territory.mjs';
import {hexCenter,neighbors as snowHexNeighbors,streamingHex,hexKey as excavationChunkKey,splitReliefHexes,hexCorners,hexesOverRect,cutReliefPolygon,terrainHex,TERRAIN_HEX_RADIUS,CHUNK_HEX_RADIUS} from './hex-grid.mjs';
import {soulSceneActors,soulSpectral,soulGhostVisible,soulHue,soulVesselLabel,addReliefSoul} from './soul-visual.mjs';
import {warCampObjects} from './war-camp.mjs';
import {REALM_LIGHT_LIMIT,effectiveRealmDarkness,realmLightAmbient,realmSkyColor,realmLights,realmManaLight,realmLightAt,paintRealmLightMap,paintRealmSpellHighlights} from './realm-lighting.mjs';
import {channelVisualKind,addReliefChannel,drawFirstPersonChannel} from "./channel-fx.mjs";
import {drawAbilityFx,spellProjectileInk} from "./ability-fx.mjs";
import {paintFootSplashes} from './foot-splash.mjs';
import {hostileRankLabel,isWildPackAlpha} from './wildlife.mjs';
import {createTerrainRoadPainter,roadFinish} from './road-surfaces.mjs';
import {roadLinePoints} from './road-alignment.mjs';
import {factionVisuals} from './factions.mjs';
import {impactSpace} from "./impact-audio.mjs";
import {fogShown,fogStamp,fogRectangle,tintFog,fogOpacity,FOG_RGB} from './distance-fog.mjs';
import {entranceSign,architectureTent,noticePosterStages} from './architecture.mjs';
import {drawMarchPennant,marchBanners} from './march.mjs';
import {roadLandHexesForCell,roadBodyCell,DAY,realmCalendarTime,REALM_FLORA,SIDE,cellKey,resourceNodesAt,resourceInstanceId,terrain,tidalCell,waterAt,waterTile,voxelType,roadAt,roadTier,realmClimate,realmNightShade,tideLevel,hash,distance,withBuildingQueries} from './world.mjs';
import {withRealmRenderQueries,realmPackPose,REALM_PLAY_RATE,realmSneaking,realmSneakVisible,realmCanSee,realmShowsStructure,explored,blocked,inRoom,houseSpec,houseLevel,matchingHouseFloor,constructionCarriers,yardPropAt,outdoorFurnitureView,corpseOnGround,corpseOnActor,corpseCarryPose,bodyCartViews,bodyCartAppearance,listFurniture,ownFixtureBatch,realmFabricationSeconds,realmCommissionSeconds} from './sim.mjs';
import {visibleCemeteryRows,cemeteryArtCount,addCemeteryArt,houseView,roomPresentation,drawSky,drawRallyCall,drawComboDots,comboRingHue,makeGroundShading,groundSoilStamp,downedCountdown,drawDownedCountdown,drawCaptainChevron} from './render.mjs';
import {foundationBodyScale} from './character-foundations.mjs';
import {addFixtureWorkshopProgress,addSmithWorkshopProgress,addWorkshopProgress} from './wayfarer-workshop.mjs';
import {addFlyingClassProp,addFlyingArrow,resourceVisualScale,addFallingTreeModel,TREE_FALL_SECONDS,addLandscapeModel,addActorModel,actorVisualHeight,addBuildingModel,addWorldProp,addYardProp,addFurnitureModel,drawEntrancePlaque,addFirstPersonEquipment} from './assets3d.mjs';
import {reliefEditIndex,reliefLocalGroundStamp,ROOM_HEIGHT,reliefVertical,tileElevation,reliefHeight,reliefProject,reliefCenter,stitchedRelief,joinedWaterCorner,reliefDiamond,waterDiamond,waterRenderHead,waterBlend,waterBlendDuration,waterTravelDuration,waterCrestOffset,waterMix,waterFacets,smoothWaterRGB,smoothWaterOpacity,SMOOTH_WATER_SHALLOW,SMOOTH_WATER_DEEP,SMOOTH_WATER_ABSORB,SMOOTH_WATER_OPACITY,SMOOTH_WATER_EXTINCTION,SMOOTH_WATER_OPAQUE_AT,SMOOTH_WATER_EDGE_START,SMOOTH_WATER_EDGE_END,RELIEF_BATCH,reliefBudget,createReliefSchedule,bridgeRenderCell,bridgeSurfaceFaces,reliefTravelHeight,perspectiveBasis,perspectiveSpace,VIEW_NEAR,VIEW_FAR} from './terrain3d.mjs';

const rgbCache=new Map();
function rgb(hex){
 let c=rgbCache.get(hex);
 if(!c){
  const i=Number.parseInt(hex.slice(1,7),16);c=[(i>>16&255)/255,(i>>8&255)/255,(i&255)/255];
  if(rgbCache.size>1024)rgbCache.clear();rgbCache.set(hex,c);
 }
 return c;
}
const roadColors={stone:'#b4aa93',wood:'#9f7956',dirt:'#b19b67'};
export class RealmMesh {
 constructor(){this.values=[];this.layers=[];this.opacity=[];this.waterDepth=new Map();this.layer=2;}
 contactPart(sel,id,start){
  if(this.values.length>start)(this.contactParts??=[]).push({sel,id,start,end:this.values.length});
 }
 append(m){
  const n=this.layers.length;
  for(const [i,v] of m.waterDepth??[])this.waterDepth.set(n+i,v);
  if(m.roomDepth?.size){const order=this.roomDepth??=new Map();for(const [i,v] of m.roomDepth)order.set(n+i,v);}
  for(const x of m.values)this.values.push(x);
  for(let i=0;i<m.layers.length;i++){this.layers.push(m.layers[i]);this.opacity.push(m.opacity[i]??1);}
 }
 tri(a,b,c,color,opacity=1){
  const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];
  const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,len=Math.hypot(nx,ny,nz)||1;
  const direction=(nx*-.39+ny*-.43+nz*.815)/len;
  const l=this.layer===3?1:this.layer===0?.54+Math.max(0,direction)*.57+Math.max(0,-direction)*.028:
  .71+Math.max(0,direction)*.34+Math.max(0,-direction)*.045;
  const col=rgb(color),r=col[0]*l,g=col[1]*l,bv=col[2]*l;
  this.layers.push(this.layer);this.opacity.push(opacity);
  // Emit the same three vertices without a temporary per-triangle array.
  this.values.push(a[0],a[1],a[2],r,g,bv,b[0],b[1],b[2],r,g,bv,c[0],c[1],c[2],r,g,bv);
 }
 waterTri(a,b,c){
  const samples=[a[3],b[3],c[3]],depth=(a[3]+b[3]+c[3])/3;
  this.waterDepth.set(this.layers.length,samples);
  this.layers.push(this.layer);this.opacity.push(smoothWaterOpacity(depth));
  for(const p of [a,b,c])this.values.push(p[0],p[1],p[2],...smoothWaterRGB(p[3]).map(v=>v/255));
 }
 groundTri(a,b,c,ac,bc,cc){
  this.layers.push(this.layer);this.opacity.push(1);
  this.values.push(a[0],a[1],a[2],ac[0],ac[1],ac[2],b[0],b[1],b[2],bc[0],bc[1],bc[2],c[0],c[1],c[2],cc[0],cc[1],cc[2]);
 }
 quad(a,b,c,d,color){this.tri(a,b,c,color);this.tri(a,c,d,color);}
 box(x,y,h,w,d,z,color,yaw=0){
  if(!(w>0&&d>0&&z>0))return;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const v=(a,b,h)=>[x+a*c-b*s,y+a*s+b*c,h];
  const points=[v(-w/2,-d/2,h),v(w/2,-d/2,h),v(w/2,d/2,h),v(-w/2,d/2,h)];
  const zTop=h+z,top=[
   [points[0][0],points[0][1],zTop],[points[1][0],points[1][1],zTop],
   [points[2][0],points[2][1],zTop],[points[3][0],points[3][1],zTop]
  ];
  this.quad(top[0],top[1],top[2],top[3],color);
  for(let i=0;i<4;i++)this.quad(points[i],points[(i+1)%4],top[(i+1)%4],top[i],color);
 }
}
// Dynamic drawing uses two reusable stores. Keep Double precision until
// the existing WebGL upload to preserve colors and previous-frame hit bounds.
export class StagedRealmMesh extends RealmMesh {
 constructor(slot,retainBytes=16*1024*1024,packedFaces=false){
  super();this.slot=slot;this.retainBytes=retainBytes;this.used=0;if(slot.data?.byteLength>retainBytes)delete slot.data;this.back=slot.data??new Float64Array(0);this.prefix=null;
  this.packedFaces=packedFaces;this.packets=[];this.runs=[];this.packedUsed=0;this.regularUsed=0;
  if(slot.packed?.byteLength>retainBytes)delete slot.packed;
  this.packedData=slot.packed??new Float64Array(0);
  this.gpuStream=packedFaces&&slot.gpuDirect?(slot.stream??=createGpuPackedStream()):null;
  if(this.gpuStream&&this.gpuStream.byteLength>retainBytes*2)this.gpuStream=slot.stream=createGpuPackedStream();

  Object.defineProperty(this,'values',{get(){this.expandAll();return this.prefix??=this.back.subarray(0,this.used);}});
 }
 reserve(n){
  const from=this.used,start=this.regularUsed,end=start+n;
  if(end>this.back.length){
   const bigger=new Float64Array(2**Math.ceil(Math.log2(Math.max(4096,end))));
   bigger.set(this.back.subarray(0,start));this.back=bigger;
   if(bigger.byteLength<=this.retainBytes)this.slot.data=bigger;else delete this.slot.data;
  }
  this.used+=n;this.regularUsed=end;this.prefix=null;
  const last=this.runs.at(-1);
  if(last?.kind==='regular'&&last.to===from)last.to=this.used;
  else this.runs.push({kind:'regular',from,to:this.used,offset:start});
  return this.back;
 }
 reservePacked(n){
  const end=this.packedUsed+n;
  if(end>this.packedData.length){
   const bigger=new Float64Array(2**Math.ceil(Math.log2(Math.max(4096,end))));
   bigger.set(this.packedData.subarray(0,this.packedUsed));this.packedData=bigger;
   if(bigger.byteLength<=this.retainBytes)this.slot.packed=bigger;else delete this.slot.packed;
  }
  return this.packedData;
 }
 packedGpuView(){return this.gpuStream?this.gpuStream.view(this.packedUsed):null;}
 exactPacket(row){
  if(!row.native)return this.packedData;
  if(row.exact)return row.exact;
  const data=new Float64Array((row.to-row.from)/18*12),[points,faces,palette,layer,transform]=row.inputs;
  if(!stageIndexedFaces(points,faces,palette,data,0,layer,transform,true))throw Error('Exact actor packet reconstruction failed');
  row.exact=data;return data;
 }
 // Compact virtual offsets preserve the original contact spans without
 // allocating unused 18-double triangles. Ordinary geometry and packed
 // faces occupy independent dense buffers in their original draw order.
 exactRange(start,end){
  if(!this.packets.length)return this.back.subarray(start,end);
  const out=new Float64Array(end-start),fields=[0,1,2,9,10,11,3,4,5,9,10,11,6,7,8,9,10,11];
  for(const row of this.runs){
   const lo=Math.max(start,row.from),hi=Math.min(end,row.to);if(lo>=hi)continue;
   if(row.kind==='regular'){out.set(this.back.subarray(row.offset+lo-row.from,row.offset+hi-row.from),lo-start);continue;}
   const src=this.exactPacket(row),base=row.native?0:row.offset;
   if((lo-row.from)%18||(hi-row.from)%18){
    for(let k=lo;k<hi;k++){const d=k-row.from;out[k-start]=src[base+Math.floor(d/18)*12+fields[d%18]];}
    continue;
   }
   for(let k=lo-start,j=base+(lo-row.from)/18*12;k<hi-start;k+=18,j+=12){
    const r=src[j+9],g=src[j+10],b=src[j+11];
    out[k]=src[j];out[k+1]=src[j+1];out[k+2]=src[j+2];out[k+3]=r;out[k+4]=g;out[k+5]=b;
    out[k+6]=src[j+3];out[k+7]=src[j+4];out[k+8]=src[j+5];out[k+9]=r;out[k+10]=g;out[k+11]=b;
    out[k+12]=src[j+6];out[k+13]=src[j+7];out[k+14]=src[j+8];out[k+15]=r;out[k+16]=g;out[k+17]=b;
   }
  }
  return out;
 }
 updateRange(start,values){
  if(!this.packets.length){this.back.set(values,start);return;}
  const end=start+values.length;
  // Selection and uniform size changes retain single face color. A
  // future arbitrary per-vertex edit still works via the exact full buffer.
  if(start%18||end%18){this.expandAll();this.back.set(values,start);return;}
  for(const row of this.packets){
   const lo=Math.max(start,row.from),hi=Math.min(end,row.to);if(lo>=hi)continue;
   for(let i=lo-start;i<hi-start;i+=18)
    if(values[i+3]!==values[i+9]||values[i+3]!==values[i+15]||values[i+4]!==values[i+10]||values[i+4]!==values[i+16]||values[i+5]!==values[i+11]||values[i+5]!==values[i+17]){
     this.expandAll();this.back.set(values,start);return;
    }
  }
  for(const row of this.runs){
   const lo=Math.max(start,row.from),hi=Math.min(end,row.to);if(lo>=hi)continue;
   if(row.kind==='regular'){this.back.set(values.subarray(lo-start,hi-start),row.offset+lo-row.from);continue;}
   const out=this.exactPacket(row),base=row.native?0:row.offset;
   for(let i=lo-start,j=base+(lo-row.from)/18*12;i<hi-start;i+=18,j+=12){
    out[j]=values[i];out[j+1]=values[i+1];out[j+2]=values[i+2];
    out[j+3]=values[i+6];out[j+4]=values[i+7];out[j+5]=values[i+8];
    out[j+6]=values[i+12];out[j+7]=values[i+13];out[j+8]=values[i+14];
    out[j+9]=values[i+3];out[j+10]=values[i+4];out[j+11]=values[i+5];
   }
   if(row.native)this.gpuStream.view(out.length,row.offset).set(out);
  }
 }
 expandAll(){
  if(!this.packets.length)return;
  const exact=this.exactRange(0,this.used);this.back=exact;this.regularUsed=this.used;
  this.packets=[];this.runs=[{kind:'regular',from:0,to:this.used,offset:0}];this.packedUsed=0;this.packedFaces=false;this.prefix=null;
  if(exact.byteLength<=this.retainBytes)this.slot.data=exact;else delete this.slot.data;
 }
 drawRanges(){
  const rows=[];
  for(const row of this.runs){
   const last=rows.at(-1),stride=row.kind==='packed'?12/18:1;
   if(last?.kind===row.kind&&last.to===row.from&&last.offset+(last.to-last.from)*stride===row.offset)last.to=row.to;
   else rows.push({...row});
  }
  return {rows,regular:this.regularUsed,packed:this.packedUsed};
 }
 copyVertexRange(source,start,end){
  const values=source.exactRange?source.exactRange(start,end):source.values.subarray?source.values.subarray(start,end):source.values.slice(start,end),
   i=this.regularUsed,data=this.reserve(end-start);
  data.set(values,i);
 }
 append(m){
  const n=this.layers.length;
  for(const [i,v] of m.waterDepth??[])this.waterDepth.set(n+i,v);
  if(m.roomDepth?.size){const order=this.roomDepth??=new Map();for(const [i,v] of m.roomDepth)order.set(n+i,v);}
  this.copyVertexRange(m,0,m.used??m.values.length);
  for(let i=0;i<m.layers.length;i++){this.layers.push(m.layers[i]);this.opacity.push(m.opacity[i]??1);}
 }
 tri(a,b,c,color,opacity=1){
  const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];
  const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,sq=nx*nx+ny*ny+nz*nz,len=Number.isFinite(sq)&&sq>1e-280?Math.sqrt(sq):Math.hypot(nx,ny,nz)||1;
  const direction=(nx*-.39+ny*-.43+nz*.815)/len;
  const l=this.layer===3?1:this.layer===0?.54+Math.max(0,direction)*.57+Math.max(0,-direction)*.028:
  .71+Math.max(0,direction)*.34+Math.max(0,-direction)*.045;
  const col=rgb(color),r=col[0]*l,g=col[1]*l,bv=col[2]*l;
  this.layers.push(this.layer);this.opacity.push(opacity);
  // Emit the same three vertices without a temporary per-triangle array.
  const i=this.regularUsed,v=this.reserve(18);
  v[i]=a[0];v[i+1]=a[1];v[i+2]=a[2];v[i+3]=r;v[i+4]=g;v[i+5]=bv;
  v[i+6]=b[0];v[i+7]=b[1];v[i+8]=b[2];v[i+9]=r;v[i+10]=g;v[i+11]=bv;
  v[i+12]=c[0];v[i+13]=c[1];v[i+14]=c[2];v[i+15]=r;v[i+16]=g;v[i+17]=bv;
 }
 // Emit indexed skin faces in a single exact staging operation. Face order,
 // vertex positions, directional shading and hit ranges are unchanged.
 indexedTriangles(points,faces,inks,transform=null){
  const count=faces.length/4,layer=this.layer,first=this.layers.length;
  this.layers.length=first+count;this.opacity.length=first+count;
  this.layers.fill(layer,first);this.opacity.fill(1,first);
  const palette=inks.map(rgb);
  if(this.packedFaces){
   const offset=this.packedUsed,stream=this.gpuStream;
   const staged=stream?stream.stage(points,faces,palette,offset,layer,transform):stageIndexedFaces(points,faces,palette,this.reservePacked(count*12),offset,layer,transform,true);
   if(staged){
    const from=this.used;this.used+=count*18;this.prefix=null;this.packedUsed+=count*12;
    const row={kind:'packed',from,to:this.used,offset,native:!!stream};
    if(stream)row.inputs=[points,faces,palette,layer,transform];
    this.packets.push(row);this.runs.push(row);return;
   }
  }
  const begin=this.regularUsed,v=this.reserve(count*18);
  if(stageIndexedFaces(points,faces,palette,v,begin,layer,transform))return;
  if(transform){const [x,y,c,s,h,floor,scale]=transform;points=points.map(([a,b,z])=>[x-c*b-s*a,y-s*b+c*a,h+(z-floor)*scale]);}
  for(let f=0,i=begin;f<faces.length;f+=4,i+=18){
   const a=points[faces[f]],b=points[faces[f+1]],c=points[faces[f+2]];
   const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];
   const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,sq=nx*nx+ny*ny+nz*nz,len=Number.isFinite(sq)&&sq>1e-280?Math.sqrt(sq):Math.hypot(nx,ny,nz)||1;
   const direction=(nx*-.39+ny*-.43+nz*.815)/len;
   const l=layer===3?1:layer===0?.54+Math.max(0,direction)*.57+Math.max(0,-direction)*.028:
    .71+Math.max(0,direction)*.34+Math.max(0,-direction)*.045;
   const col=palette[faces[f+3]],r=col[0]*l,g=col[1]*l,bv=col[2]*l;
   v[i]=a[0];v[i+1]=a[1];v[i+2]=a[2];v[i+3]=r;v[i+4]=g;v[i+5]=bv;
   v[i+6]=b[0];v[i+7]=b[1];v[i+8]=b[2];v[i+9]=r;v[i+10]=g;v[i+11]=bv;
   v[i+12]=c[0];v[i+13]=c[1];v[i+14]=c[2];v[i+15]=r;v[i+16]=g;v[i+17]=bv;
  }
 }

}
// At map zoom the face is only a few CSS pixels across. Keep close actors
// detailed regardless of zoom, while distant faces follow projected scale.
// The local actor and creation studio always use the full game model.
export function actorMeshDetail(cam,actor,localId,ground=0,basis=null){
 if(actor.id===localId||actor.creature||actor.dead)return true;
 const dx=actor.x-cam.x,dy=actor.y-cam.y;
 if(dx*dx+dy*dy<=16)return true;
 if(!cam.fp)return cam.scale>=24;
 const lens=basis??perspectiveBasis(cam);
 const depth=perspectiveSpace(cam,actor.x,actor.y,ground+.80,lens).z;
 return depth>=VIEW_NEAR&&cam.h*.5*lens.lens>=depth*24;
}
// Character creation uses exactly the live world's humanoid mesh. Draw a
// small study from the front with a CPU painter, not a second avatar art set.
const previewLoads=new WeakMap();
export function drawHeroPreview(canvas,appearance,angle=.32,portrait=false){
 const ctx=canvas?.getContext?.('2d');
 if(!ctx||canvas.width<8||canvas.height<8)return false;
 const rigged=wayfarerCharactersReady();
 if(!rigged){
  const pending=previewLoads.has(canvas);
  previewLoads.set(canvas,[appearance,angle,portrait]);
  if(!pending)loadWayfarerCharacters().then(data=>{
   const latest=previewLoads.get(canvas);
   previewLoads.delete(canvas);
   if(data&&latest)drawHeroPreview(canvas,...latest);
  });
 }
 if(canvas.dataset)canvas.dataset.characterArt=rigged?'wayfarer':'fallback';
 const w=canvas.width,h=canvas.height,scale=portrait?Math.min(w*2.05,h*1.58)*175/(appearance?.height??175):Math.min(w*.77,h*.72),x=w*.50,
  y=portrait?h*.48+scale*(appearance?.height??175)/175*(rigged?.90:.81):h*.88;
 const spin=Number.isFinite(angle)?angle:.32,mesh=new RealmMesh();
 addActorModel(mesh,{x:0,y:0,hp:100,id:'character-preview',role:2,appearance,aimX:Math.cos(spin),aimY:Math.sin(spin)},0,0,0,0,true);
 const bg=ctx.createLinearGradient(0,0,0,h);
 bg.addColorStop(0,'#26352f');bg.addColorStop(1,'#101815');
 ctx.clearRect(0,0,w,h);ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 ctx.beginPath();ctx.ellipse(x,y,scale*.22,scale*.043,0,0,Math.PI*2);ctx.fillStyle='#060c0a82';ctx.fill();
 const project=(a,b,z)=>[x+b*scale,y-(z*.98-a*.19)*scale];
 const faces=[];
 for(let i=0;i<mesh.values.length;i+=18){
  const v=mesh.values,k=[i,i+6,i+12],pts=k.map(j=>project(v[j],v[j+1],v[j+2]));
  const [r,g,b]=[v[i+3],v[i+4],v[i+5]].map(q=>Math.max(0,Math.min(255,Math.round(q*275))));
  const z=k.reduce((sum,j)=>sum+v[j]*.98+v[j+2]*.19,0);
  faces.push({pts,z,color:'rgb('+r+','+g+','+b+')'});
 }
 faces.sort((a,b)=>a.z-b.z);
 for(const {pts,color} of faces){
  ctx.beginPath();ctx.moveTo(...pts[0]);ctx.lineTo(...pts[1]);ctx.lineTo(...pts[2]);ctx.closePath();
  ctx.fillStyle=color;ctx.fill();
 }
 return true;
}
function makeGPU(canvas,direct=false){
 // A display canvas can hand its frame to the browser compositor directly.
 // Only the detached compatibility path needs a preserved framebuffer.
 const gl=canvas.getContext('webgl',{alpha:false,antialias:!direct,depth:true,preserveDrawingBuffer:!direct});
 if(!gl)return null;
 const info=gl.getExtension?.('WEBGL_debug_renderer_info'),
  renderer=info?String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)):null;
 const groundBump=installGroundBump(gl);
 const software=/swiftshader|llvmpipe|softpipe|software raster|basic render|lavapipe/i.test(renderer??'');
 const faceInstancing=!software&&gl.getParameter(gl.MAX_VERTEX_ATTRIBS)>=8?gl.getExtension('ANGLE_instanced_arrays'):null;
 const packedFaces=!!faceInstancing;
 // Older WebGL implementations can expose a smaller fragment-uniform budget.
 const budget=gl.getParameter?.(gl.MAX_FRAGMENT_UNIFORM_VECTORS);
 const lightLimit=Number.isFinite(budget)&&budget>=16?Math.min(REALM_LIGHT_LIMIT,Math.max(2,Math.floor((budget-8)/2))):REALM_LIGHT_LIMIT;
 const mistGLSL=`
 varying mediump vec2 mistOffset;
 uniform highp vec4 worldMist;
 uniform mediump float fogRoll;
 uniform mediump vec3 realmFogInk;
 vec3 distanceMist(vec3 color){
  if(worldMist.w<=0.)return color;
  float ripple=.7*sin(dot(mistOffset,vec2(.16,.09))+fogRoll);
  return mix(color,realmFogInk,smoothstep(worldMist.z+ripple,worldMist.w,length(mistOffset))*.96);
 }`;
 const pointLightsGLSL=`
 varying mediump vec3 realmLightPoint;
 uniform int realmLightCount;
 uniform mediump float realmLightCeiling;
 uniform mediump vec4 realmLightPos[${lightLimit}];
 uniform mediump vec3 realmLightRGB[${lightLimit}];
 vec3 realmLocalGlow(){
  vec3 glow=vec3(0.);
  for(int i=0;i<${lightLimit};i++){
   if(i>=realmLightCount)break;
   vec4 lamp=realmLightPos[i];
   vec3 d=realmLightPoint-lamp.xyz;
   float falloff=max(0.,1.-(dot(d.xy,d.xy)+1.9*d.z*d.z)*lamp.w);
   glow+=realmLightRGB[i]*(falloff*falloff);
  }
  if(realmLightCeiling>1.3){float peak=max(glow.r,max(glow.g,glow.b));glow/=1.+.62*peak;}
  return glow;
 }`;
 const lensGLSL=`
 uniform highp vec4 worldMist;
 varying mediump vec2 mistOffset;
 uniform vec2 perspective;
 uniform vec4 look;
 varying mediump float horizon;
 vec4 projectRealm(vec3 v){
  if(perspective.y>0.){
   float along=dot(v.xy,look.xy),side=dot(v.xy,vec2(-look.y,look.x));
   float up=v.z*look.z-along*look.w,depth=along*look.z+v.z*look.w;
   horizon=depth;
   return vec4(side*perspective.x,up*perspective.y,depth*${((VIEW_FAR+VIEW_NEAR)/(VIEW_FAR-VIEW_NEAR)).toFixed(8)}-${(2*VIEW_FAR*VIEW_NEAR/(VIEW_FAR-VIEW_NEAR)).toFixed(8)},depth);
  }
  horizon=0.;
  if(perspective.y<0.)return vec4(v.x*unit.x,-v.y*unit.y,-v.z/224.,1.);
  float x=.70710678*(v.x-v.y),h=.70710678*(v.x+v.y);
  return vec4(x*unit.x,(v.z*.69397406-h*.72)*unit.y,-(h*.69397406+v.z*.72)/224.,1.);
 }`;
 const vertex=`attribute vec3 pos; attribute vec3 color; attribute float transparency; varying mediump float fade; uniform vec3 eye; uniform vec2 unit; uniform vec4 localGust; uniform float gustClock; varying mediump vec3 shade; varying mediump vec3 realmLightPoint; varying mediump vec2 groundUV;
 ${lensGLSL}
 ${packedFaces?'attribute vec3 cornerB; attribute vec3 cornerC; attribute float cornerIndex; uniform bool compactFace;':''}
 void main(){
  vec3 modelPos=pos;
  ${packedFaces?'if(compactFace)modelPos=cornerIndex<.5?pos:cornerIndex<1.5?cornerB:cornerC;':''}
  vec3 v=modelPos-eye;shade=color;
  // Authored foliage flex is encoded in the otherwise unused integer
  // portion of red; no extra vertex attribute, upload or terrain rebuild.
  if(color.r>=2.){
   float tag=floor(color.r),flex=(tag-2.)/32.;shade.r=fract(color.r)*2.;
   if(localGust.w>0.){
    vec2 d=v.xy-localGust.xy;float r=length(d);
    float bound=1.-smoothstep(.10,1.,r/max(.1,localGust.z));
    vec2 radial=d/max(.1,r),curl=vec2(-radial.y,radial.x);
    float gust=.55+.45*sin(gustClock*(1.8+1.4*localGust.w)+dot(d,vec2(1.1,1.7)));
    v.xy+=(radial*.65+curl*.45)*(.12+.35*gust)*flex*flex*localGust.w*bound;
   }
  }
  groundUV=(modelPos.xy-floor(eye.xy/${GROUND_BUMP_PERIOD}.0)*${GROUND_BUMP_PERIOD}.0)/${GROUND_BUMP_PERIOD}.0;
  gl_Position=projectRealm(v);fade=transparency;realmLightPoint=v;mistOffset=modelPos.xy-worldMist.xy;
 }`;
 const fragment=`precision mediump float; varying mediump vec3 shade; varying mediump float horizon; uniform mediump vec3 fogSky; uniform mediump vec3 ambient; varying mediump float fade; uniform bool spectral; uniform mediump vec4 cavityCut; uniform mediump vec4 viewCut; uniform mediump vec4 localShade; uniform bool coverPass; varying mediump vec2 groundUV; uniform sampler2D groundGrain; uniform bool bumpGround;
 ${mistGLSL}
 ${pointLightsGLSL}
 // Ordered coverage is stable across frames and writes depth only where a
 // pixel is drawn. Unlike blended layers, a roof and several walls do
 // not accumulate opacity or hide the actor behind their depth.
 float order2(vec2 p){return 2.*p.x+3.*p.y-4.*p.x*p.y;}
 float coveragePattern(){
  vec2 p=floor(gl_FragCoord.xy);
  return (4.*order2(mod(p,2.))+order2(mod(floor(p*.5),2.))+.5)/16.;
 }
 void main(){if(cavityCut.w>0.&&realmLightPoint.z>cavityCut.z&&distance(realmLightPoint.xy,cavityCut.xy)<cavityCut.w)discard;
 float coverage=coverPass?fade:1.;
 if(viewCut.w>0.){
  vec2 delta=realmLightPoint.xy-viewCut.xy;
  float d=length(delta),along=(delta.x+delta.y)*.70710678,across=(delta.x-delta.y)*.70710678;
  float lifted=along*.72-(realmLightPoint.z-viewCut.z-.44)*.69397406;
  float area=max(1.-smoothstep(2.9,${CAMERA_CLEAR_RADIUS.toFixed(2)},d),
    (1.-smoothstep(1.35,3.4,length(vec2(across,lifted))))*(1.-smoothstep(15.,18.,d)));
  float rise=smoothstep(.08,.31,realmLightPoint.z-viewCut.z);
  float front=smoothstep(-.08,.22,(delta.x+delta.y)*.70710678);
  coverage*=1.-viewCut.w*.97*area*rise*front;
 }
 if(coverage<1.&&coverage<coveragePattern())discard;
 vec3 lit=spectral?shade:shade*clamp(ambient+realmLocalGlow(),.02,realmLightCeiling);
 if(localShade.w>0.&&!spectral)lit*=1.-localShade.w*(1.-smoothstep(.1,1.,distance(realmLightPoint.xy,localShade.xy)/max(.1,localShade.z)));
 if(bumpGround){vec2 slope=texture2D(groundGrain,groundUV).rg-vec2(.5019608);lit*=1.+dot(slope,vec2(.22,.25));}gl_FragColor=vec4(distanceMist(mix(lit,fogSky,smoothstep(16.,35.,horizon)*.91)),coverPass?1.:fade);}`;
 function compile(type,code){
  const shader=gl.createShader(type);gl.shaderSource(shader,code);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  return shader;
 }
 const program=gl.createProgram();
 gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const p=gl.getAttribLocation(program,'pos'),c=gl.getAttribLocation(program,'color'),eye=gl.getUniformLocation(program,'eye'),unit=gl.getUniformLocation(program,'unit'),ambient=gl.getUniformLocation(program,'ambient');
 const cb=packedFaces?gl.getAttribLocation(program,'cornerB'):-1,cc=packedFaces?gl.getAttribLocation(program,'cornerC'):-1,ci=packedFaces?gl.getAttribLocation(program,'cornerIndex'):-1,compactUniform=packedFaces?gl.getUniformLocation(program,'compactFace'):null;
 const packedBuffer=packedFaces?gl.createBuffer():null,cornerBuffer=packedFaces?gl.createBuffer():null;
 if(packedFaces){gl.bindBuffer(gl.ARRAY_BUFFER,cornerBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,1,2]),gl.STATIC_DRAW);}

 // Reconstruct a near surface from the moving particle field. On devices
 // without vertex texture reads keep the same optical reconstruction.
 const displacement=gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)>0;
 const fluidVertex=`attribute vec4 surface; attribute float bed; attribute vec4 waterOffset; attribute vec4 aeration; varying mediump vec2 current; varying mediump float bubbles;
 uniform vec3 eye; uniform vec2 unit; uniform mediump vec3 ambient; uniform float phase;
 uniform lowp sampler2D parcels; uniform highp vec2 patchOrigin;
 varying mediump float depth; varying mediump vec2 waterPos; varying mediump vec3 realmLightPoint;
 ${lensGLSL}
 void main(){
  current=aeration.zw; bubbles=mix(aeration.x,aeration.y,phase);
  float z=mix(surface.z,surface.w,phase);
  vec2 flowShift=mix(waterOffset.xy,waterOffset.zw,phase),xy=surface.xy+flowShift;
  waterPos=(xy-patchOrigin)/24.;
  depth=z-bed;
  ${displacement?`float fade=1.-smoothstep(.24,.48,length(waterPos-.5));
  float lift=(texture2D(parcels,waterPos).r-.50196)*fade*.035;
  z+=lift*smoothstep(.0,.19,depth);`:''}
  vec3 v=vec3(xy,z+.012)-eye;
  gl_Position=projectRealm(v);realmLightPoint=v;mistOffset=xy-worldMist.xy;
 }`;
 const fluidFragment=`precision mediump float; varying mediump float bubbles; varying mediump vec2 current; uniform lowp sampler2D parcels;
 varying mediump float depth; varying mediump vec2 waterPos;
 uniform highp vec2 patchOrigin; uniform float surfaceTime;
 uniform mediump vec3 ambient; uniform mediump vec3 fogSky; uniform mediump float waterVertical; varying mediump float horizon;
 ${mistGLSL}
 ${pointLightsGLSL}
 void main(){
  if(depth<=0.)discard;
  float column=max(0.,depth/waterVertical);
  float seal=smoothstep(2.2,${SMOOTH_WATER_OPAQUE_AT.toFixed(1)},column);
  float transmission=exp(-${SMOOTH_WATER_ABSORB}*max(0.,column-.06))*(1.-seal);
  vec3 color=mix(vec3(${SMOOTH_WATER_DEEP.map(v=>(v/255).toFixed(6)).join(',')}),vec3(${SMOOTH_WATER_SHALLOW.map(v=>(v/255).toFixed(6)).join(',')}),transmission)*clamp(ambient+realmLocalGlow(),.02,realmLightCeiling);
  float edge=smoothstep(${SMOOTH_WATER_EDGE_START},${SMOOTH_WATER_EDGE_END},column);
  float fill=mix(${SMOOTH_WATER_OPACITY.toFixed(1)}*(1.-exp(-${SMOOTH_WATER_EXTINCTION}*column)),1.,seal)*edge;
  vec2 uv=waterPos;
  float local=1.-smoothstep(.24,.48,length(uv-.5));
  vec3 sampleP=texture2D(parcels,uv).rgb;
  vec2 off=vec2(1./192.,0.);
  vec2 slope=vec2(texture2D(parcels,uv+off).r-texture2D(parcels,uv-off).r,
                  texture2D(parcels,uv+off.yx).r-texture2D(parcels,uv-off.yx).r)*local*.22;
  // The ambient ripple is defined once in world space, independent of
  // chunk, camera or particle-density patch. Local impacts add detail
  // smoothly, never a bright rectangle of unrelated standing waves.
  highp vec2 world=uv*24.+patchOrigin;
  highp float t=surfaceTime;
  vec2 ripple=vec2(cos(dot(world,vec2(4.1,1.7))+t*1.8),sin(dot(world,vec2(-1.4,3.7))-t*1.3))*.06;
  ripple+=vec2(sin(dot(world,vec2(1.2,-2.1))+t*.67),cos(dot(world,vec2(2.4,.4))-t*.9))*.034;
  vec3 normal=normalize(vec3(-slope-ripple,1.));
  float gleam=pow(max(0.,dot(normal,normalize(vec3(.24,-.19,1.)))),68.);
  float density=local*(sampleP.r-.502);
  color=mix(color,vec3(.075,.47,.57)*ambient,.31*(1.-seal));
  color+=ambient*(.045*density+.17*gleam+.12*dot(slope+ripple,vec2(-.6,.8)));
  float cap=clamp(.19*smoothstep(.19,.87,sampleP.g)*local+.29*bubbles,0.,.64)*edge;
  color=mix(color,vec3(.86,.96,.97)*ambient,cap);
  fill=max(fill,edge*smoothstep(.0,.07,column)*(.45+density*.22));
  fill=mix(fill,.94,cap);
  float wetFilm=local*smoothstep(.001,.014,column)*smoothstep(.04,.45,sampleP.b);
  fill=max(fill,wetFilm*(.42+.22*min(1.,length(current))));
  color=mix(color,fogSky,smoothstep(16.,35.,horizon)*.91);
  gl_FragColor=vec4(distanceMist(color),fill);
 }`;
 const fluid=gl.createProgram();
 gl.attachShader(fluid,compile(gl.VERTEX_SHADER,fluidVertex));
 gl.attachShader(fluid,compile(gl.FRAGMENT_SHADER,fluidFragment));gl.linkProgram(fluid);
 if(!gl.getProgramParameter(fluid,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(fluid));
 const sampler=gl.getUniformLocation(fluid,'parcels'),origin=gl.getUniformLocation(fluid,'patchOrigin');
 const tex=gl.createTexture();
 let px=0,py=0;
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,patchSize,patchSize,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.activeTexture(gl.TEXTURE0);
 const attrs=['surface','bed','waterOffset','aeration'].map(name=>gl.getAttribLocation(fluid,name));
 const [fe,fu,fa,fp,fd,ft]=['eye','unit','ambient','phase','waterVertical','surfaceTime'].map(name=>gl.getUniformLocation(fluid,name));
 const lenses=[program,fluid].map(p=>['perspective','look','fogSky','worldMist','fogRoll'].map(k=>gl.getUniformLocation(p,k)));
 const lightingUniforms=[program,fluid].map(p=>['realmLightCount','realmLightPos[0]','realmLightRGB[0]','realmFogInk','realmLightCeiling'].map(k=>gl.getUniformLocation(p,k)));
 const lightPos=new Float32Array(4*lightLimit),lightInk=new Float32Array(3*lightLimit);
 const updateLight=(i,lights,rgb)=>{
  const [count,positions,colors,mist,ceiling]=lightingUniforms[i];
  gl.uniform1f(ceiling,lights.some(l=>l.magic)?2.35:1.25);
  gl.uniform1i(count,Math.min(lightLimit,lights.length));
  if(lights.length){gl.uniform4fv(positions,lightPos);gl.uniform3fv(colors,lightInk);}
  gl.uniform3f(mist,.43*rgb[0],.53*rgb[1],.55*rgb[2]);
 };
 const setLens=(i,b,cam,sky,time)=>{
  const [perspective,look,fog,mist,roll]=lenses[i],f=cam.mist;
  gl.uniform4f(mist,f?.x??0,f?.y??0,f?.inner??0,f?.outer??0);gl.uniform1f(roll,(time*.38)%6.2831853);
  gl.uniform3f(fog,...sky);
  gl.uniform2f(perspective,b?b.lens*cam.h/cam.w:0,b?.lens??(cam.commandTopDown?-1:0));
  if(b)gl.uniform4f(look,b.c,b.s,b.cp,b.sp);
 };
 const cavityUniform=gl.getUniformLocation(program,'cavityCut'), bumpUniform=gl.getUniformLocation(program,'bumpGround');
 const groundSampler=gl.getUniformLocation(program,'groundGrain');
 const viewCutUniform=gl.getUniformLocation(program,'viewCut'),coverUniform=gl.getUniformLocation(program,'coverPass');
 const gustUniform=gl.getUniformLocation(program,'localGust'),gustClock=gl.getUniformLocation(program,'gustClock'),shadeUniform=gl.getUniformLocation(program,'localShade');
 const spectralInk=gl.getUniformLocation(program,'spectral'),spectralFade=gl.getAttribLocation(program,'transparency');
 const soulBuffer=gl.createBuffer(),fadeBuffer=gl.createBuffer();
 // Project exact extrema once per static batch. At runtime orthographic
 // terrain patches outside the actual canvas do not need vertex processing.
 const orthoBounds=mesh=>{
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,north=Infinity,south=-Infinity,west=Infinity,east=-Infinity;const v=mesh.values;
  for(let i=0;i<v.length;i+=6){
   const x=Math.SQRT1_2*(v[i]-v[i+1]),y=Math.SQRT1_2*.72*(v[i]+v[i+1])-.693974063*v[i+2];
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
   west=Math.min(west,v[i]);east=Math.max(east,v[i]);north=Math.min(north,v[i+1]);south=Math.max(south,v[i+1]);
  }
  return {left,right,top,bottom,north,south,west,east};
 };
 const terrain=gl.createBuffer(),groundBuffers=new Map(),waters=new Map(),fluidBatches=new Map(),objects=gl.createBuffer();
 const commandBuffers=new Map();let staticBatch=null;let count=0,activeGround=[],terrainScope,terrainModel;
 // WebGL takes a copy. Reuse CPU upload space and pass only this draw's exact range.
 let streamVertices=new Float32Array(0),streamOpacity=new Float32Array(0);
 const capacity=need=>2**Math.ceil(Math.log2(Math.max(1,need)));
 const vertexData=(values,usage)=>{
  if(values instanceof Float32Array)return values;
  if(usage!==gl.STREAM_DRAW)return new Float32Array(values);
  if(streamVertices.length<values.length)streamVertices=new Float32Array(capacity(values.length));
  streamVertices.set(values);return streamVertices.subarray(0,values.length);
 };
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.useProgram(program);
 function upload(buffer,mesh,usage){
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,vertexData(mesh.values,usage),usage);
  return mesh.values.length/6;
 }
 function draw(buffer,n,start=0){
  if(!n)return;
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,3,gl.FLOAT,false,24,0);
  gl.enableVertexAttribArray(c);gl.vertexAttribPointer(c,3,gl.FLOAT,false,24,12);
  gl.drawArrays(gl.TRIANGLES,start,n);
 }
 let compactUpload=new Float32Array(0);
 function drawDynamic(scene){
  if(!packedFaces||!scene.packets?.length){
   draw(objects,upload(objects,scene,gl.STREAM_DRAW));return;
  }
  const {rows,regular,packed}=scene.drawRanges();
  if(streamVertices.length<regular)streamVertices=new Float32Array(capacity(regular));
  let gpuPacked=scene.packedGpuView();
  if(!gpuPacked){
   if(compactUpload.length<packed)compactUpload=new Float32Array(capacity(packed));
   compactUpload.set(scene.packedData.subarray(0,packed));gpuPacked=compactUpload.subarray(0,packed);
  }
  streamVertices.set(scene.back.subarray(0,regular));
  gl.bindBuffer(gl.ARRAY_BUFFER,objects);gl.bufferData(gl.ARRAY_BUFFER,streamVertices.subarray(0,regular),gl.STREAM_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,packedBuffer);gl.bufferData(gl.ARRAY_BUFFER,gpuPacked,gl.STREAM_DRAW);
  let instanced=false;
  const reset=()=>{
   if(!instanced)return;
   gl.uniform1i(compactUniform,0);
   for(const attr of [p,c,cb,cc])faceInstancing.vertexAttribDivisorANGLE(attr,0);
   for(const attr of [cb,cc,ci])gl.disableVertexAttribArray(attr);
   instanced=false;
  };
  for(const row of rows){
   if(row.kind==='regular'){reset();draw(objects,(row.to-row.from)/6,row.offset/6);continue;}
   if(!instanced){
    gl.uniform1i(compactUniform,1);gl.bindBuffer(gl.ARRAY_BUFFER,cornerBuffer);
    gl.enableVertexAttribArray(ci);gl.vertexAttribPointer(ci,1,gl.FLOAT,false,4,0);
    for(const attr of [p,c,cb,cc]){gl.enableVertexAttribArray(attr);faceInstancing.vertexAttribDivisorANGLE(attr,1);}
    instanced=true;
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,packedBuffer);
   const offset=row.offset*4;
   gl.vertexAttribPointer(p,3,gl.FLOAT,false,48,offset);
   gl.vertexAttribPointer(cb,3,gl.FLOAT,false,48,offset+12);
   gl.vertexAttribPointer(cc,3,gl.FLOAT,false,48,offset+24);
   gl.vertexAttribPointer(c,3,gl.FLOAT,false,48,offset+36);
   faceInstancing.drawArraysInstancedANGLE(gl.TRIANGLES,0,3,(row.to-row.from)/18);
  }
  reset();
 }
 return {kind:'webgl',software,packedFaces,setTerrain(m,mist,patches){
   if(terrainModel!==m){count=upload(terrain,m,gl.STATIC_DRAW);terrainModel=m;}
   if(terrainScope!==patches.scope){terrainScope=patches.scope;for(const q of groundBuffers.values())gl.deleteBuffer(q.buffer);groundBuffers.clear();}
   activeGround=[];
   for(const [id,mesh] of patches){
    let q=groundBuffers.get(id);const token=reliefToken(mesh);
    if(q?.token!==token){
     const buffer=q?.buffer??gl.createBuffer();
     q={token,bytes:mesh.values.length*4,buffer,count:upload(buffer,mesh,gl.STATIC_DRAW),ground:id.startsWith('hex:'),bounds:orthoBounds(mesh)};
    }
    groundBuffers.delete(id);groundBuffers.set(id,q);activeGround.push(q);
   }
   if(patches.keepBytes){
    let bytes=0,kept=0;
    for(const [id,q] of groundBuffers)if(!patches.resident.has(id)){bytes+=q.bytes;kept++;}
    for(const [id,q] of groundBuffers)if(!patches.resident.has(id)&&(bytes>patches.keepBytes||kept>520)){
     gl.deleteBuffer(q.buffer);groundBuffers.delete(id);bytes-=q.bytes;kept--;
    }
    return;
   }
   for(const [id,v] of groundBuffers)if(!patches.resident.has(id)){
    gl.deleteBuffer(v.buffer);groundBuffers.delete(id);
   }
   const bound=Math.max(112,patches.size);
   while(groundBuffers.size>bound){
    const id=groundBuffers.keys().next().value;
    gl.deleteBuffer(groundBuffers.get(id).buffer);groundBuffers.delete(id);
   }
  },
  setWater(id,m){
   const prior=waters.get(id);
   if(!m?.values.length){if(prior){gl.deleteBuffer(prior.buffer);waters.delete(id);}return;}
   const buffer=prior?.buffer??gl.createBuffer();
   waters.set(id,{buffer,count:upload(buffer,m,gl.DYNAMIC_DRAW),snow:id.startsWith('voxel-snow:'),bounds:orthoBounds(m)});
  },
  particleField({ox,oy,field}){
   px=ox;py=oy;
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,patchSize,patchSize,gl.RGBA,gl.UNSIGNED_BYTE,field);
   gl.activeTexture(gl.TEXTURE0);
  },
  setFluid(id,values,start,duration,endsDry){
   const prior=fluidBatches.get(id);
   if(!values?.length){if(prior){gl.deleteBuffer(prior.buffer);fluidBatches.delete(id);}return;}
   const buffer=prior?.buffer??gl.createBuffer();
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.DYNAMIC_DRAW);
   let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,west=Infinity,east=-Infinity,north=Infinity,south=-Infinity;
   for(let i=0;i<values.length;i+=13){
    west=Math.min(west,values[i]-.34);east=Math.max(east,values[i]+.34);north=Math.min(north,values[i+1]-.34);south=Math.max(south,values[i+1]+.34);
    const x=Math.SQRT1_2*(values[i]-values[i+1]),y=Math.SQRT1_2*.72*(values[i]+values[i+1]);
    left=Math.min(left,x-.34);right=Math.max(right,x+.34);
    top=Math.min(top,y-.693974063*Math.max(values[i+2],values[i+3])-.34);
    bottom=Math.max(bottom,y-.693974063*Math.min(values[i+2],values[i+3])+.34);
   }
   fluidBatches.set(id,{buffer,count:values.length/13,start,duration,endsDry,bounds:{left,right,top,bottom,west,east,north,south}});
  },
  render(cam,scene,c,night,ctx,time,vertical=2,lights=[],souls=null,fading=null,cameraCover=null,commandSolids=null){
   if(gl.isContextLost())return false;
   gl.viewport(0,0,canvas.width,canvas.height);
   const basis=cam.fp?perspectiveBasis(cam):null;
   const channel=cam.channelWeather,skyDimming=basis&&channel?.shade?channel.shade*Math.max(0,1-Math.hypot(channel.x-cam.x,channel.y-cam.y)/Math.max(.1,channel.radius)):0;
   const sky=realmSkyColor(night).map(v=>v*(1-.64*skyDimming));
   if(basis)gl.clearColor(...sky,1);
   else gl.clearColor(.072*(1-.82*night),.114*(1-.82*night),.145*(1-.82*night),1);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   const rgb=realmLightAmbient(night,c.cloud);
   for(let i=0;i<Math.min(lightLimit,lights.length);i++){
    const q=lights[i];lightPos.set([q.x-cam.x,q.y-cam.y,q.z-(cam.h3??0),1/(q.radius*q.radius)],i*4);
    lightInk.set(q.rgb.map(v=>v*q.power),i*3);
   }
   gl.useProgram(program);setLens(0,basis,cam,sky,time);updateLight(0,lights,rgb);
   gl.uniform4f(gustUniform,channel?channel.x-cam.x:0,channel?channel.y-cam.y:0,channel?.radius??0,channel?.wind??0);
   gl.uniform4f(shadeUniform,channel?channel.x-cam.x:0,channel?channel.y-cam.y:0,channel?.radius??0,channel?.shade??0);
   gl.uniform1f(gustClock,(time/REALM_PLAY_RATE)%3600);
   gl.uniform1i(spectralInk,0);gl.disableVertexAttribArray(spectralFade);gl.vertexAttrib1f(spectralFade,1);
   gl.uniform3f(eye,cam.x,cam.y,cam.h3??0);gl.uniform2f(unit,2*cam.scale/cam.w,2*cam.scale/cam.h);gl.uniform3f(ambient,...rgb);
   const cut=cam.cavityCut,clear=cam.viewCut;
   gl.uniform1i(coverUniform,0);
   const clearGround=on=>on&&clear?
    gl.uniform4f(viewCutUniform,clear.x-cam.x,clear.y-cam.y,clear.z-(cam.h3??0),clear.amount):
    gl.uniform4f(viewCutUniform,0,0,0,0);
   clearGround(true);
   const x=Math.SQRT1_2*(cam.x-cam.y),y=Math.SQRT1_2*.72*(cam.x+cam.y)-.693974063*(cam.h3??0);
   const a=cam.w*.5/cam.scale+.08,b=cam.h*.5/cam.scale+.08;
   const shown=q=>basis||(cam.commandTopDown?q.bounds.west<cam.x+a&&q.bounds.east>cam.x-a&&q.bounds.north<cam.y+b&&q.bounds.south>cam.y-b:q.bounds.left<x+a&&q.bounds.right>x-a&&q.bounds.top<y+b&&q.bounds.bottom>y-b);
   const bump=groundBump&&(cam.fp||cam.scale>=14)&&cam.mist?.mode!=='low';
   if(bump){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,groundBump);gl.uniform1i(groundSampler,0);}
   gl.uniform1i(bumpUniform,Number(!!bump));
   if(cut){
    gl.uniform4f(cavityUniform,cut.x-cam.x,cut.y-cam.y,cut.z-(cam.h3??0),cut.r??1.22);
    for(const q of activeGround)if(q.ground&&shown(q))draw(q.buffer,q.count);
    gl.uniform4f(cavityUniform,0,0,0,0);
    gl.uniform1i(bumpUniform,0);clearGround(false);
    for(const q of activeGround)if(!q.ground&&shown(q))draw(q.buffer,q.count);
   }else for(const q of activeGround)if(q.ground&&shown(q))draw(q.buffer,q.count);
   gl.uniform1i(bumpUniform,0);
   clearGround(false);
   if(!cut)for(const q of activeGround)if(!q.ground&&shown(q))draw(q.buffer,q.count);
   draw(terrain,count);
   if(cut){
    for(const w of waters.values())if(!w.snow&&shown(w))draw(w.buffer,w.count);
    gl.uniform4f(cavityUniform,cut.x-cam.x,cut.y-cam.y,cut.z-(cam.h3??0),cut.r??1.22);
    for(const w of waters.values())if(w.snow&&shown(w))draw(w.buffer,w.count);
    gl.uniform4f(cavityUniform,0,0,0,0);
   }else{
    for(const w of waters.values())if(!w.snow&&shown(w))draw(w.buffer,w.count);
    if(clear)clearGround(true);
    for(const w of waters.values())if(w.snow&&shown(w))draw(w.buffer,w.count);
    clearGround(false);
   }
   // Reuse GPU copies of unchanged opaque town models. Their live scene,
   // material, depth and lighting are unchanged; only the upload is skipped.
   // A stable ordered list of opaque geometry can be issued as one draw.
   // Keep original primitive order, same shader, and all original vertices.
   // Fall back to the existing per-model cache when the list is changing.
   const solids=commandSolids??[],byteLimit=(cam.handheld?8:48)*1024*1024;
   const same=staticBatch&&staticBatch.meshes.length===solids.length&&solids.every((m,i)=>m===staticBatch.meshes[i]);
   if(!same){
    if(staticBatch?.buffer)gl.deleteBuffer(staticBatch.buffer);
    staticBatch=solids.length>3?{meshes:solids.slice(),buffer:null}:null;
   }else if(!staticBatch.buffer){
    const length=solids.reduce((n,m)=>n+m.values.length,0);
    if(length*4<=byteLimit){
     const data=new Float32Array(length);let at=0;
     for(const m of solids){data.set(m.values,at);at+=m.values.length;}
     const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
     staticBatch.buffer=buffer;staticBatch.count=length/6;staticBatch.bytes=length*4;
     for(const q of commandBuffers.values())gl.deleteBuffer(q.buffer);commandBuffers.clear();
    }
   }
   if(staticBatch?.buffer)draw(staticBatch.buffer,staticBatch.count);
   else for(const mesh of solids){
    let q=commandBuffers.get(mesh);
    if(!q){const buffer=gl.createBuffer();q={buffer,count:upload(buffer,mesh,gl.STATIC_DRAW),bytes:mesh.values.length*4};}
    else commandBuffers.delete(mesh);
    commandBuffers.set(mesh,q);draw(q.buffer,q.count);
   }
   const limit=commandSolids?Math.max(96,commandSolids.length*2):0;
   let residentBytes=0;for(const q of commandBuffers.values())residentBytes+=q.bytes;
   // Current visible models are touched last. Clear older GPU copies first;
   // even if a huge view exceeds the cap, no simulation/picking is affected.
   while(commandBuffers.size>limit||residentBytes>byteLimit){
    const [mesh,q]=commandBuffers.entries().next().value;gl.deleteBuffer(q.buffer);commandBuffers.delete(mesh);residentBytes-=q.bytes;
   }
   drawDynamic(scene);
   const withFadeMesh=mesh=>{
    gl.bindBuffer(gl.ARRAY_BUFFER,fadeBuffer);
    const n=mesh.opacity.length*3;
    if(streamOpacity.length<n)streamOpacity=new Float32Array(capacity(n));
    for(let i=0,j=0;i<mesh.opacity.length;i++,j+=3)streamOpacity[j]=streamOpacity[j+1]=streamOpacity[j+2]=mesh.opacity[i];
    gl.bufferData(gl.ARRAY_BUFFER,streamOpacity.subarray(0,n),gl.STREAM_DRAW);
    gl.enableVertexAttribArray(spectralFade);gl.vertexAttribPointer(spectralFade,1,gl.FLOAT,false,0,0);
    draw(soulBuffer,upload(soulBuffer,mesh,gl.STREAM_DRAW));
    gl.disableVertexAttribArray(spectralFade);
   };
   if(cameraCover?.opacity.length){
    gl.uniform1i(coverUniform,1);withFadeMesh(cameraCover);gl.uniform1i(coverUniform,0);
   }
   if(fluidBatches.size){
   gl.useProgram(fluid);gl.uniform1i(sampler,1);gl.uniform2f(origin,px,py);setLens(1,basis,cam,sky,time);updateLight(1,lights,rgb);gl.uniform1f(fd,vertical);gl.uniform1f(ft,time/REALM_PLAY_RATE);
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   gl.uniform3f(fe,cam.x,cam.y,cam.h3??0);gl.uniform2f(fu,2*cam.scale/cam.w,2*cam.scale/cam.h);gl.uniform3f(fa,...rgb);
   for(const [id,w] of fluidBatches){
    const phase=waterBlend(time,w.start,w.duration);
    if(phase===1&&w.endsDry){gl.deleteBuffer(w.buffer);fluidBatches.delete(id);continue;}
    if(!shown(w))continue;
    gl.uniform1f(fp,phase);gl.bindBuffer(gl.ARRAY_BUFFER,w.buffer);
    const sizes=[4,1,4,4],stride=52;let offset=0;
    for(let i=0;i<attrs.length;i++){
     gl.enableVertexAttribArray(attrs[i]);gl.vertexAttribPointer(attrs[i],sizes[i],gl.FLOAT,false,stride,offset);offset+=sizes[i]*4;
    }
    gl.drawArrays(gl.TRIANGLES,0,w.count);
   }
   for(const j of attrs)gl.disableVertexAttribArray(j);
   }
   const blendMesh=(mesh,spectral)=>{
    if(!mesh?.opacity.length)return;
    gl.useProgram(program);gl.uniform1i(spectralInk,Number(spectral));
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    withFadeMesh(mesh);
   };
   blendMesh(fading,false);blendMesh(souls,true);
   gl.depthMask(true);gl.disable(gl.BLEND);
   return true;
  }};
}
// Some embedded browsers restrict WebGL. Keep the same 3D geometry and
// orthographic projection with an ordered Canvas software surface instead.
export function foliageRed(value){return value>=2?(value-Math.floor(value))*2:value;}
export function markFoliageFlex(model,start,height,reach=1.6){
 // Retain the original red color to float precision. Root vertices
 // have zero flex; upper foliage has progressively more displacement.
 for(let i=start;i<model.values.length;i+=6){
  const w=Math.round(Math.max(0,Math.min(1,(model.values[i+2]-height)/reach))*32);
  if(w)model.values[i+3]=2+w+model.values[i+3]*.5;
 }
}
function projectPolygons(mesh,mist=null,topDown=false){
 const m=mesh.values,items=[],S=Math.SQRT1_2,T=.72,R=Math.sqrt(1-T*T);
 for(let k=0;k<m.length;k+=18){
  let depth=0;const pane=[];
  for(let i=k;i<k+18;i+=6){
   const p=(m[i]+m[i+1])*S;
   if(topDown){pane.push(m[i],m[i+1]);depth+=m[i+2];}
   else{pane.push((m[i]-m[i+1])*S,p*T-m[i+2]*R);depth+=p*R+m[i+2]*T;}
  }
  const layer=mesh.layers[k/18]??2;
  const tint=mist?[0,6,12].map(o=>tintFog(mist,m[k+o],m[k+o+1],foliageRed(m[k+o+3]),m[k+o+4],m[k+o+5])):null;
  const n=(offset,j)=>Math.round(Math.max(0,Math.min(1,tint?tint[offset/6][j-3]:j===3?foliageRed(m[k+offset+j]):m[k+offset+j]))*255);
  const colors=layer===0?[0,6,12].map(offset=>[n(offset,3),n(offset,4),n(offset,5)]):null;
  const component=(i)=>colors?Math.round((colors[0][i]+colors[1][i]+colors[2][i])/3):n(0,i+3);
  const spread=colors?Math.max(...[0,1,2].map(i=>Math.max(colors[0][i],colors[1][i],colors[2][i])-Math.min(colors[0][i],colors[1][i],colors[2][i]))):0;
  const bounds=[Math.min(pane[0],pane[2],pane[4]),Math.max(pane[0],pane[2],pane[4]),Math.min(pane[1],pane[3],pane[5]),Math.max(pane[1],pane[3],pane[5])];
  const worldCenter=layer===0?[(m[k]+m[k+6]+m[k+12])/3,(m[k+1]+m[k+7]+m[k+13])/3,(m[k+2]+m[k+8]+m[k+14])/3]:null;
  const worldTop=worldCenter?Math.max(m[k+2],m[k+8],m[k+14]):null;
  items.push({pane,bounds,layer,worldCenter,worldTop,dither:mesh.objectDither?.has(k/18),waterDepth:mesh.waterDepth?.get(k/18),opacity:mesh.opacity[k/18]??1,depth:mesh.roomDepth?.get(k/18)??depth/3,r:component(0),g:component(1),b:component(2),shade:spread>=9?colors:null});
 }
 return items.sort(reliefDepthOrder);
}
const reliefDepthOrder=(a,b)=>a.depth-b.depth||a.layer-b.layer;
// Canvas has no mesh-gradient API. Each primary ramp is the barycentric
// weight of its vertex, calculated from the opposite edge. Summing those
// weights paints the same color interpolation as WebGL, including cliffs.
function canvasGroundShade(ctx,points,colors,red,green,blue){
 const [a,b,c]=points;
 if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))<.8)return false;
 const ramps=[];
 for(let i=0;i<3;i++){
  const P=points[i],Q=points[(i+1)%3],R=points[(i+2)%3];
  const dx=R[0]-Q[0],dy=R[1]-Q[1],d2=dx*dx+dy*dy;
  if(d2<.25)return false;
  const t=((P[0]-Q[0])*dx+(P[1]-Q[1])*dy)/d2;
  const gradient=ctx.createLinearGradient(Q[0]+dx*t,Q[1]+dy*t,P[0],P[1]);
  if(!gradient?.addColorStop)return false;
  const [r,g,b]=colors[i];
  gradient.addColorStop(0,'#000');gradient.addColorStop(1,'rgb('+Math.round(r*red)+','+Math.round(g*green)+','+Math.round(b*blue)+')');
  ramps.push(gradient);
 }
 ctx.fillStyle='#000';ctx.fill();ctx.globalCompositeOperation='lighter';
 for(const ramp of ramps){ctx.fillStyle=ramp;ctx.fill();}
 ctx.globalCompositeOperation='source-over';
 return true;
}
const SOFTWARE_BINS=48,SOFTWARE_PAD=108;
function faceBounds(f,scale,dx,dy){
 return [f.bounds[0]*scale+dx,f.bounds[1]*scale+dx,f.bounds[2]*scale+dy,f.bounds[3]*scale+dy];
}
function canvasWaterShade(ctx,pts,depth,light,mist=null,x=0,y=0){
 const [a,b,c]=pts,[p,q,r]=depth;
 const ax=b[0]-a[0],ay=b[1]-a[1],bx=c[0]-a[0],by=c[1]-a[1],det=ax*by-ay*bx;
 const low=Math.min(p,q,r),high=Math.max(p,q,r);
 const rgba=d=>{
  const color=smoothWaterRGB(d).map((v,i)=>v*light[i]/255);
  return 'rgba('+tintFog(mist,x,y,...color).map(v=>Math.round(v*255)).join(',')+','+smoothWaterOpacity(d)+')';
 };
 ctx.globalAlpha=1;
 if(high-low<.035||Math.abs(det)<.8){ctx.fillStyle=rgba((p+q+r)/3);ctx.fill();return;}
 const dx=((q-p)*by-(r-p)*ay)/det,dy=(ax*(r-p)-bx*(q-p))/det;
 const norm=dx*dx+dy*dy,start=(low-p)/norm,end=(high-p)/norm;
 const gradient=ctx.createLinearGradient(a[0]+dx*start,a[1]+dy*start,a[0]+dx*end,a[1]+dy*end);
 for(const t of [0,.33,.66,1])gradient.addColorStop(t,rgba(low+(high-low)*t));
 ctx.fillStyle=gradient;ctx.fill();
}
const softwareDither=new WeakMap();
function softCoverPattern(ctx,color,r,g,b,opacity){
 const bins=Math.round(opacity*16),key=color*16+bins;
 let bank=softwareDither.get(ctx);
 if(!bank){bank=new Map();softwareDither.set(ctx,bank);}
 if(bank.has(key))return bank.get(key);
 const tile=ctx.canvas?.ownerDocument?.createElement('canvas');if(!tile)return null;
 tile.width=tile.height=4;const c=tile.getContext('2d');if(!c)return null;
 c.fillStyle='rgb('+r+','+g+','+b+')';
 const order=(x,y)=>2*x+3*y-4*x*y;
 for(let y=0;y<4;y++)for(let x=0;x<4;x++)if(4*order(x%2,y%2)+order(x>>1,y>>1)<bins)c.fillRect(x,y,1,1);
 const pattern=ctx.createPattern(tile,'repeat');if(!pattern)return null;
 if(bank.size>=256)bank.delete(bank.keys().next().value);
 bank.set(key,pattern);return pattern;
}
function drawSoftFaces(ctx,faces,view,limit,keep=()=>true){
 let last=-1,gradients=0,waterGradients=0,batch=-1,count=0;
 const {scale,dx,dy,w:hx,h:hy,red,green,blue,handheld}=view;
 const widen=1+.35/Math.max(4,scale),cap=handheld?40:240;
 const flush=()=>{if(batch>=0){ctx.fill();batch=-1;count=0;}};
 for(const f of faces){
  const box=faceBounds(f,scale,dx,dy);
  if(box[0]>hx||box[1]<0||box[2]>hy||box[3]<0||!keep(f,box))continue;
  const v=f.pane,a=v[0]*scale+dx,b=v[1]*scale+dy,u=v[2]*scale+dx,w=v[3]*scale+dy,e=v[4]*scale+dx,t=v[5]*scale+dy;
  const alpha=f.opacity*(f.worldCenter?terrainCameraCoverage(view.clear,...f.worldCenter):1);
  const water=f.waterDepth&&scale>=10&&waterGradients<cap;
  const gradient=alpha>=.999&&f.shade&&scale>=12&&gradients<limit;
  // Only consecutive opaque terrain faces with the same ink share a
  // path. Any water, cover, translucent or depth-sensitive prop
  // flushes the path first, maintaining the exact painter order.
  const together=handheld&&f.layer===0&&alpha>=.999&&!water&&!gradient;
  const quant=(n)=>together?Math.min(255,(n+2)&~3):n;
  const r=quant(f.r*red|0),g=quant(f.g*green|0),bv=quant(f.b*blue|0),col=r<<16|g<<8|bv;
  if(!together||batch!==col||count>=64){
   flush();if(col!==last){ctx.fillStyle='rgb('+r+','+g+','+bv+')';last=col;}
   ctx.globalAlpha=alpha;ctx.beginPath();
   if(together)batch=col;
  }
  if(f.layer===0){
   const x=(a+u+e)/3,y=(b+w+t)/3;
   // Keep paths consistently wound when faces combine and overlap.
   const flip=together&&(u-a)*(t-b)-(w-b)*(e-a)<0;
   ctx.moveTo(x+(a-x)*widen,y+(b-y)*widen);
   if(flip){ctx.lineTo(x+(e-x)*widen,y+(t-y)*widen);ctx.lineTo(x+(u-x)*widen,y+(w-y)*widen);}
   else{ctx.lineTo(x+(u-x)*widen,y+(w-y)*widen);ctx.lineTo(x+(e-x)*widen,y+(t-y)*widen);}
  }else{ctx.moveTo(a,b);ctx.lineTo(u,w);ctx.lineTo(e,t);}
  ctx.closePath();
  if(together){count++;continue;}
  if(f.dither&&alpha<.999){
   const pattern=softCoverPattern(ctx,col,r,g,bv,alpha);
   if(pattern){ctx.globalAlpha=1;ctx.fillStyle=pattern;last=-1;}
   ctx.fill();
  }else if(water){
   canvasWaterShade(ctx,[[a,b],[u,w],[e,t]],f.waterDepth,[red,green,blue]);waterGradients++;last=-1;
  }else if(gradient&&canvasGroundShade(ctx,[[a,b],[u,w],[e,t]],f.shade,red,green,blue)){
   gradients++;last=-1;
  }else ctx.fill();
 }
 flush();ctx.globalAlpha=1;
}
function* mergeFaces(a,b){
 let i=0,j=0;
 while(i<a.length||j<b.length)yield a[i]&&(!b[j]||reliefDepthOrder(a[i],b[j])<=0)?a[i++]:b[j++];
}
function softwareVisibility(view,live){
 const width=Math.ceil(view.w/SOFTWARE_BINS),height=Math.ceil(view.h/SOFTWARE_BINS);
 const depth=new Float64Array(width*height);depth.fill(Infinity);
 const scan=(box,visit)=>{
  if(box[0]>view.w||box[1]<0||box[2]>view.h||box[3]<0)return false;
  const x0=Math.max(0,Math.floor((box[0]-.6)/SOFTWARE_BINS)),x1=Math.min(width-1,Math.floor((box[1]+.6)/SOFTWARE_BINS));
  const y0=Math.max(0,Math.floor((box[2]-.6)/SOFTWARE_BINS)),y1=Math.min(height-1,Math.floor((box[3]+.6)/SOFTWARE_BINS));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(visit(y*width+x))return true;
  return false;
 };
 for(const f of live)scan(faceBounds(f,view.scale,view.dx,view.dy),i=>{depth[i]=Math.min(depth[i],f.depth);return false;});
 return {clip(ctx){
  ctx.beginPath();
  for(let y=0;y<height;y++){
   let start=-1;
   for(let x=0;x<=width;x++){
    const touched=x<width&&depth[y*width+x]<Infinity;
    if(touched&&start<0)start=x;
    else if(!touched&&start>=0){ctx.rect(start*SOFTWARE_BINS,y*SOFTWARE_BINS,(x-start)*SOFTWARE_BINS,SOFTWARE_BINS);start=-1;}
   }
  }
  ctx.clip();
 },occludes:(f,box)=>scan(box,i=>f.depth>=depth[i])};
}
function paintPerspectiveSoftware(ctx,cam,meshes,night,climate,lights){
 const b=perspectiveBasis(cam),w=cam.w,h=cam.h,f=h*.5*b.lens,faces=[];
 const clip=(a,v)=>{
  const t=(VIEW_NEAR-a.z)/(v.z-a.z);
  return {x:waterMix(a.x,v.x,t),y:waterMix(a.y,v.y,t),z:VIEW_NEAR,d:waterMix(a.d??0,v.d??0,t)};
 };
 const ambient=realmLightAmbient(night,climate.cloud);
 for(const mesh of meshes){
  const values=mesh.values,opacities=mesh.opacity;
  for(let i=0;i<values.length;i+=18){
   const p=[],depth=mesh.waterDepth?.get(i/18);
   for(let j=i;j<i+18;j+=6){
    const point=perspectiveSpace(cam,values[j],values[j+1],values[j+2],b);
    if(depth)point.d=depth[(j-i)/6];
    p.push(point);
   }
   if(p.every(v=>v.z<VIEW_NEAR)||p.every(v=>v.z>VIEW_FAR))continue;
   const points=[];
   for(let j=0;j<3;j++){
    const a=p[j],d=p[(j+1)%3],inA=a.z>=VIEW_NEAR,inB=d.z>=VIEW_NEAR;
    if(inA)points.push(a);
    if(inA!==inB)points.push(clip(a,d));
   }
   const q=points.map(v=>[w*.5+v.x*f/v.z,h*.5-v.y*f/v.z]);
   if(q.every(v=>v[0]<0)||q.every(v=>v[0]>w)||q.every(v=>v[1]<0)||q.every(v=>v[1]>h))continue;
   const x=(values[i]+values[i+6]+values[i+12])/3,y=(values[i+1]+values[i+7]+values[i+13])/3;
   const z=(values[i+2]+values[i+8]+values[i+14])/3,lightRGB=mesh.layers[i/18]===3?[1,1,1]:realmLightAt(ambient,lights,x,y,z);
   const shade=[3,4,5].map((k,n)=>(k===3?foliageRed(values[i+k])+foliageRed(values[i+k+6])+foliageRed(values[i+k+12]):values[i+k]+values[i+k+6]+values[i+k+12])/3*lightRGB[n]);
   const mist=cam.mist?fogOpacity(cam.mist,x,y):0;
   const rgb=shade.map((v,n)=>Math.round(Math.max(0,Math.min(1,v+(FOG_RGB[n]*ambient[n]-v)*mist))*255));
   faces.push({q,z:points.reduce((n,v)=>n+v.z,0)/points.length,rgb,alpha:opacities[i/18]??1,
    depth:depth?points.slice(0,3).map(p=>p.d):null,x,y,lightRGB});
  }
 }
 ctx.fillStyle='rgb('+realmSkyColor(night).map(v=>Math.round(v*255)).join(',')+')';
 ctx.fillRect(0,0,w,h);faces.sort((a,b)=>b.z-a.z);
 let gradients=240;
 for(const {q,rgb,alpha,depth,x,y,lightRGB} of faces){
  ctx.beginPath();ctx.moveTo(...q[0]);for(const v of q.slice(1))ctx.lineTo(...v);ctx.closePath();
  if(depth&&gradients>0){canvasWaterShade(ctx,q,depth,lightRGB);gradients--;}
  else{ctx.fillStyle='rgb('+rgb.join(',')+')';ctx.globalAlpha=alpha;ctx.fill();}
 }
 ctx.globalAlpha=1;
}
function makeSoftware(owner){
 let still=[],rawStill=null,staticMist=null,wet=[],wetDirty=false,ground=null,layer=null,layerCtx=null,lastScale=null,coverLayer=null,coverCtx=null;
 const waters=new Map(),rawWet=new Map(),projected=new WeakMap();
 let patches=[],topDown=false;
 const rebuild=()=>{
  const m=rawStill,mist=staticMist;if(!m)return;
  const stamp=fogStamp(mist)+'/'+topDown,all=projectPolygons(m,mist,topDown);
  for(const mesh of patches){
   let item=projected.get(mesh);
   if(!item||item.stamp!==stamp){item={stamp,faces:projectPolygons(mesh,mist,topDown)};projected.set(mesh,item);}
   for(const f of item.faces)all.push(f);
  }
  still=all.sort(reliefDepthOrder);for(const f of still)f.still=true;ground=null;
 };
 return {kind:'canvas',setTerrain(m,mist,groundPatches){rawStill=m;patches=[...groundPatches.values()];staticMist=mist;rebuild();},setWater(id,m){
  if(m?.values.length){waters.set(id,projectPolygons(m,staticMist,topDown));rawWet.set(id,m);}
  else{waters.delete(id);rawWet.delete(id);}
  wetDirty=true;
 },render(cam,scene,c,night,ctx,time,vertical,lights=[],souls=null,fading=null,cameraCover=null){
  if(cam.fp){paintPerspectiveSoftware(ctx,cam,[...patches,rawStill,...rawWet.values(),scene,cameraCover,fading,souls].filter(Boolean),night,c,lights);return true;}
  if(!!cam.commandTopDown!==topDown){topDown=!!cam.commandTopDown;rebuild();for(const [id,m] of rawWet)waters.set(id,projectPolygons(m,staticMist,topDown));wetDirty=true;}
  if(wetDirty){wet=[...waters.values()].flat().sort(reliefDepthOrder);wetDirty=false;}
  const scale=cam.scale,S=Math.SQRT1_2,R=Math.sqrt(1-.72*.72),w=cam.w,h=cam.h;
  const dx=w*.5-(topDown?cam.x:(cam.x-cam.y)*S)*scale,dy=h*.5-(topDown?cam.y:((cam.x+cam.y)*S*.72-(cam.h3??0)*R))*scale;
  // Quantizing light for cached terrain avoids rerasterizing an entire sky
  // transition. Active items use the same light so occlusion has no seams.
  const dim=1-Math.round(Math.min(.16,c.cloud*.12)*40)/40,red=dim,green=dim,blue=dim;
  const view={dx,dy,scale,w,h,red,green,blue,clear:cam.viewCut,handheld:cam.handheld};
  const stamp=[scale,w,h,dim].join('/');
  if(layer===null){
   try{layer=owner?.createElement('canvas');layerCtx=layer?.getContext('2d',{alpha:false});}catch{}
   if(!layerCtx)layer=false;
  }
  if(!cam.cavityCut&&!cam.viewCut&&layerCtx&&(lastScale===null||lastScale===scale)&&w*h<4600000&&
     (!ground||ground.stamp!==stamp||Math.abs(dx-ground.dx)>SOFTWARE_PAD-3||Math.abs(dy-ground.dy)>SOFTWARE_PAD-3)){
   const ox=Math.round(dx),oy=Math.round(dy),pad=SOFTWARE_PAD;
   const sw=Math.ceil(w+pad*2),sh=Math.ceil(h+pad*2);
   if(layer.width!==sw)layer.width=sw;
   if(layer.height!==sh)layer.height=sh;
   layerCtx.fillStyle='#14232d';layerCtx.fillRect(0,0,sw,sh);
   drawSoftFaces(layerCtx,still,{...view,dx:ox+pad,dy:oy+pad,w:sw,h:sh},cam.handheld?8:72);
   ground={stamp,dx:ox,dy:oy};
  }
  lastScale=scale;
  const cached=!cam.cavityCut&&!cam.viewCut&&ground?.stamp===stamp&&Math.abs(dx-ground.dx)<SOFTWARE_PAD-2&&Math.abs(dy-ground.dy)<SOFTWARE_PAD-2;
  const live=projectPolygons(scene,cam.mist,topDown),moving=[...mergeFaces(wet,live)];
  if(cameraCover?.opacity.length)moving.push(...projectPolygons(cameraCover,cam.mist,topDown));
  if(fading?.opacity.length)moving.push(...projectPolygons(fading,cam.mist,topDown));
  if(souls?.opacity.length)moving.push(...projectPolygons(souls,cam.mist,topDown));
  if(cameraCover?.opacity.length||fading?.opacity.length||souls?.opacity.length)moving.sort(reliefDepthOrder);
  if(cam.viewCut){
   if(coverLayer===null){
    try{coverLayer=owner?.createElement('canvas');coverCtx=coverLayer?.getContext('2d');}catch{}
    if(!coverCtx)coverLayer=false;
   }
   if(coverCtx){
    const cut=cam.viewCut,center=reliefProject(cam,cut.x,cut.y,cut.z+.44);
    const near=f=>{
     const pt=f.worldCenter;
     if(!pt||f.worldTop<=cut.z+.08)return false;
     const a=pt[0]-cut.x,b=pt[1]-cut.y;
     return a+b>-.15&&a*a+b*b<18**2;
    };
    // Software has no depth-aware coverage shader. A separate layer
    // applies one soft window to the foreground land, rather than adding
    // the alpha of multiple triangle faces until the cliff is opaque.
    const outer=CAMERA_CLEAR_RADIUS*scale,left=Math.floor(Math.max(0,center.x-outer)),top=Math.floor(Math.max(0,center.y-outer));
    const tw=Math.ceil(Math.min(w,center.x+outer)-left),th=Math.ceil(Math.min(h,center.y+outer)-top);
    if(tw>0&&th>0){
     if(coverLayer.width!==tw)coverLayer.width=tw;
     if(coverLayer.height!==th)coverLayer.height=th;
     ctx.fillStyle='#14232d';ctx.fillRect(0,0,w,h);
     drawSoftFaces(ctx,mergeFaces(still,moving),{...view,clear:null},cam.handheld?4:20,f=>!near(f));
     const foreground=still.filter(near);
     coverCtx.clearRect(0,0,tw,th);
     drawSoftFaces(coverCtx,foreground,{...view,dx:dx-left,dy:dy-top,w:tw,h:th,clear:null},0);
     const u=center.x-left,v=center.y-top,g=coverCtx.createRadialGradient(u,v,outer*.42,u,v,outer);
     for(const [at,opacity] of [[0,.97],[.48,.69],[.77,.25],[1,0]])g.addColorStop(at,'rgba(0,0,0,'+(opacity*cut.amount)+')');
     coverCtx.globalCompositeOperation='destination-out';coverCtx.fillStyle=g;coverCtx.fillRect(0,0,tw,th);coverCtx.globalCompositeOperation='source-over';
     // Keep polygons visible outside the soft window's rectangle.
     ctx.save();ctx.beginPath();ctx.rect(0,0,w,h);ctx.rect(left,top,tw,th);ctx.clip('evenodd');
     drawSoftFaces(ctx,foreground,{...view,clear:null},0);ctx.restore();
     ctx.drawImage(coverLayer,left,top);
     return true;
    }
   }
  }
  if(cached){
   ctx.drawImage(layer,dx-ground.dx-SOFTWARE_PAD,dy-ground.dy-SOFTWARE_PAD);
   if(!moving.length)return true;
   const dirty=softwareVisibility(view,moving);
   ctx.save();dirty.clip(ctx);
    // Draw all moving faces and only the nearer static faces capable of
   // covering them. Scissor exact screen bins so repainting one face can't
   // overwrite an untouched part of the cached terrain.
   drawSoftFaces(ctx,mergeFaces(still,moving),view,cam.handheld?4:20,(f,box)=>!f.still||dirty.occludes(f,box));
   ctx.restore();
  }else{
   ctx.fillStyle='#14232d';ctx.fillRect(0,0,w,h);
   const cut=cam.cavityCut;
   drawSoftFaces(ctx,mergeFaces(still,moving),view,cam.handheld?4:20,cut?f=>{
    const pt=f.worldCenter;
    return !pt||pt[2]<=cut.z||Math.hypot(pt[0]-cut.x,pt[1]-cut.y)>=(cut.r??1.22);
   }:undefined);
  }
  return true;
 }};
}
function appendLandResources(s,p,cam,climate,region,x,y,t,tier,model,native,falls,contacts,previewHeight=null,lowFoliage=false){
  model.layer=2;
  if(!waterTile(t)&&(!tier||tier==='foot')){
    const close=(x+.5-region.x)**2+(y+.5-region.y)**2<=34.8**2;
    const nodes=resourceNodesAt(s,x,y,close);
    const habitat=nodes.some(n=>n.kind==='grass')?grassHabitat(s,x,y,t):'meadow';
    for(const node of nodes){
     const n=node.kind;if(n==='spring')native.push({x,y,t});
     const rx=node.x??x+.5,ry=node.y??y+.5;
    if(n&&n!=='clear'&&chartedWorld(p,rx,ry)&&(n!=='grass'||close)){
     const natural=reliefHeight(s,rx,ry),h=previewHeight?previewHeight(rx,ry,natural):natural;
     if(h===null||previewHeight&&n==='spring')continue;
     if(previewHeight&&rootedTimber(n)&&Number.isFinite(node.fellAt)&&node.fellAt+TREE_FALL_SECONDS>=s.time-.5)continue;
     const gap=(rx-region.x)**2+(ry-region.y)**2;
     const detail=cam.mist?.mode!=='low'&&gap<=(cam.fp?10:cam.scale>=22?18:9)**2?1:0;
     const start=model.values.length;
     const dry=n==='spring'&&s.directed&&!waterAt(s,x,y),kind=dry?(detail?'drySpring':'stone'):n;
     addLandscapeModel(model,kind,rx,ry,h,resourceDesignSeed(node),climate,resourceVisualScale(node),REALM_FLORA[node.species],n!=='bush'||node.food>0,node.deposit,n==='grass'?grassModelDetail(gap,lowFoliage,!!previewHeight):detail,node.axes,habitat);
     if(n==='tree'||n==='bush'||n==='grass'||n==='sapling')markFoliageFlex(model,start,h,n==='tree'?1.8:n==='grass'?.46:.7);
     if(n==='stump'&&node.growth>0){
      const growing=model.values.length;
      addLandscapeModel(model,'tree',rx,ry,h+.24*(1-node.growth),resourceDesignSeed(node,'growth'),climate,
       resourceVisualScale(node)*(.055+.945*node.growth),REALM_FLORA[node.species],true,null,detail);
      markFoliageFlex(model,growing,h,.35+1.25*node.growth);
     }
     contacts.set(resourceInstanceId(x,y,node),renderedBounds(model,start));
     if(rootedTimber(n)&&Number.isFinite(node.fellAt)&&node.fellAt+TREE_FALL_SECONDS>=s.time-.5)falls.push({node,x:rx,y:ry,v:resourceDesignSeed(node,'fallen'),detail});
    }
    }
    // Never populate the early overview with cosmetic meshes. That path
    // exists only to make the terrain appear quickly during cold streaming.
    if(!previewHeight&&foliageVisible(cam)){
     const gap=(x+.5-region.x)**2+(y+.5-region.y)**2,detail=woodlandPlantDetail(gap,lowFoliage);
     const row=detail>=0&&t==='forest'?woodlandCoverAt(s,x,y,t,tier,nodes,climate):null;
     if(row&&chartedWorld(p,row.x,row.y)){const start=model.values.length,h=reliefHeight(s,row.x,row.y);addWoodlandPlant(model,row,h,climate,detail);markFoliageFlex(model,start,h,.6);contacts.set(resourceInstanceId(x,y,row),renderedBounds(model,start));}
    }
 }
}
function paintLand(s,p,cam,climate,region,cells,roadPainter,lowFoliage=false){
 const model=new RealmMesh(),native=[],falls=[],contacts=new Map();
 const roadArt=!cam.fp&&!cam.commandTopDown&&!cam.handheld&&cam.mist?.mode!=='low'&&cam.scale>=22;
 const snow=Math.round(climate.snowCover*10)/10;
 for(const {x,y} of cells){
  const t=terrain(s,x,y),v=hash(s.seed,x,y,82),material=voxelType(s,x,y);
  const tidal=tidalCell(s,x,y,t);
  if(t==='river'||tidal)native.push({x,y,t,tidal});
  model.layer=1;
  const tier=roadTier(s,x,y);
  const bridge=tier&&tier!=='foot'?bridgeRenderCell(s,x,y,(u,v)=>explored(p,u,v)):null;
  if(bridge){
   const faces=bridgeSurfaceFaces(bridge);
   if(!roadArt||!paintWayfarerBridge(model,bridge,tier,faces,snow))
    for(const [a,b,c] of faces)model.tri(a,b,c,roadColors[bridge.kind]);
   if(roadArt)addBridgeFacing(model,bridge);
  }
  if(tier&&!bridge?.deck){
   const paint=roadPainter();
   for(const h of roadLandHexesForCell(s,x,y)){
    if(!chartedHex(p,h.q,h.r))continue;
    const base=roadFinish(h.kind,h.tier,snow);
    const finish=roadArt&&base.type==='dirt'&&s.fineEarth&&workedRoadHex(s,h.q,h.r)?wayfarerWorkedTrailFinish(base):base;
    const fine=fineTerrainActive(s,h.x,h.y)?fineHexSurface(s,h.q,h.r):null;
    if(fine){
     const vertical=reliefVertical(s);
     paint.hex(model,fine.corners,finish,{x:h.x,y:h.y,z:fine.z},vertical);
    }else paint.hex(model,hexCorners(h.q,h.r,TERRAIN_HEX_RADIUS),finish);
   }
  }
  appendLandResources(s,p,cam,climate,region,x,y,t,tier,model,native,falls,contacts,null,lowFoliage);
  if(!waterTile(t)&&(!tier||tier==='foot')){
     if(material==='rubble'){
    const h=reliefHeight(s,x+.5,y+.5);for(let i=0;i<3;i++)model.box(x+.31+i*.15,y+.52-i*.075,h,.14+i*.021,.16,.07+i*.02,'#9b9a8c',v*4+i);
   }
  }
 }
 return {model,native,falls,contacts};
}
const hexCenterForSnow=(q,r)=>hexCenter(q,r,TERRAIN_HEX_RADIUS);
const WATER_BATCH=12;
const waterBatch=(x,y)=>cellKey(Math.floor(x/WATER_BATCH),Math.floor(y/WATER_BATCH));
function affectWaterBatches(dirty,x,y){
 dirty.add(waterBatch(x,y));
 // Shared corners read four neighboring tiles, even across batch boundaries.
 for(const u of [x-1,x+1])for(const v of [y-1,y+1])dirty.add(waterBatch(u,v));
}
const DRY_GAP=.018;
const oceanMeshes=new Map();
// Cache the polygon topology by batch. A rectangle is only a buffer
// ownership boundary: the actual water is triangulated from hexes, with
// identical samples at the perimeter shared by both detail levels.
export function oceanBatchPolygons(x0,y0,x1,y1){
 const id=[x0,y0,x1,y1].join('/'),known=oceanMeshes.get(id);if(known)return known;
 const rim=[{x:x0,y:y0},{x:x1,y:y0},{x:x1,y:y1},{x:x0,y:y1}];
 const out=[];
 for(const h of hexesOverRect(x0,y0,x1,y1,CHUNK_HEX_RADIUS)){
  const poly=cutReliefPolygon(hexCorners(h.q,h.r,CHUNK_HEX_RADIUS).map(v=>({...v,z:0,ink:[0,0,0]})),rim);
  if(poly.length<3)continue;
  let area=0;
  for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];area+=(a.x-x0)*(b.y-y0)-(b.x-x0)*(a.y-y0);}
  if(area>1e-8)out.push(poly.map(v=>[v.x,v.y]));
 }
 if(oceanMeshes.size>=120)oceanMeshes.delete(oceanMeshes.keys().next().value);
 oceanMeshes.set(id,out);return out;
}
function fluidSample(s,x,y,ground,shape){
 const m=s.waterMotion?.[cellKey(x,y)];
 const center=ground.length-1;
 let shift=[0,0];
 if(s.fineWaterVersion!==1&&s.waterFlowPace===2&&m?.crest>.018&&shape&&shape.every((q,i)=>q[2]-ground[i][2]>.18)&&
    ground.every(q=>Math.abs(q[2]-ground[center][2])<.22)){
  const sample=(u,v)=>s.waterMotion?.[cellKey(u,v)]?.crest??0;
  shift=waterCrestOffset(m.crest,sample(x-1,y),sample(x+1,y),sample(x,y-1),sample(x,y+1));
 }
 // Interpolate the sparse motion field at shared vertices. Per-tile
 // foam constants leave visible squares where two hex parents meet.
 let mist;
 if(shape&&s.waterMotion&&(
  m?.foam||s.waterMotion[cellKey(x-1,y)]?.foam||s.waterMotion[cellKey(x+1,y)]?.foam||
  s.waterMotion[cellKey(x,y-1)]?.foam||s.waterMotion[cellKey(x,y+1)]?.foam||
  s.waterMotion[cellKey(x-1,y-1)]?.foam||s.waterMotion[cellKey(x+1,y+1)]?.foam||
  s.waterMotion[cellKey(x-1,y+1)]?.foam||s.waterMotion[cellKey(x+1,y-1)]?.foam)){
  mist=ground.map(([u,v])=>{
   const i=Math.floor(u-.5),j=Math.floor(v-.5),a=u-.5-i,b=v-.5-j;
   let f=0,dx=0,dy=0;
   for(let k=0;k<4;k++){
    const p=s.waterMotion[cellKey(i+(k&1),j+(k>>1))];
    if(!p?.foam)continue;
    const weight=(k&1?a:1-a)*(k&2?b:1-b);
    f+=p.foam*weight;dx+=(p.x||0)*(p.flow??.38)*weight;dy+=(p.y||0)*(p.flow??.38)*weight;
   }
   return [Math.min(1,f),dx,dy];
  });
 }
 return {shift,mist,z:shape?shape.map(p=>p[2]):ground.map(p=>p[2]-DRY_GAP)};
}
function sampleBetween(a,b,t){
 if(t===0||a===b)return a;if(t===1)return b;
 const mist=(a.mist??b.mist)?.map((_,i)=>[0,1,2].map(j=>waterMix(a.mist?.[i][j]??0,b.mist?.[i][j]??0,t)));
 return {mist,shift:[0,1].map(i=>waterMix(a.shift?.[i]??0,b.shift?.[i]??0,t)),z:a.z.map((v,i)=>waterMix(v,b.z[i],t))};
}
const fluidEqual=(a,b)=>a.z.length===b.z.length&&a.z.every((_,i)=>[0,1,2].every(j=>(a.mist?.[i][j]??0)===(b.mist?.[i][j]??0)))&&a.z.every((v,i)=>v===b.z[i])&&[0,1].every(i=>(a.shift?.[i]??0)===(b.shift?.[i]??0));
function packFluid(pairs){
 const values=[];
 for(const {ground,from,to} of pairs.values())for(let f=0,n=ground.length-1;f<n;f++)for(const i of [f,(f+1)%n,n]){
  const [u,v,b]=ground[i];
  values.push(u,v,from.z[i],to.z[i],b,
   i===n?from.shift?.[0]??0:0,i===n?from.shift?.[1]??0:0,i===n?to.shift?.[0]??0:0,i===n?to.shift?.[1]??0:0,from.mist?.[i][0]??0,to.mist?.[i][0]??0,to.mist?.[i][1]??0,to.mist?.[i][2]??0);
 }
 return values;
}
function bakeFluid(s,pairs,t){
 const mesh=new RealmMesh();mesh.layer=1;
 for(const {ground,from,to,x,y} of pairs.values()){
  const m=sampleBetween(from,to,t);
  if(!m.z.some((z,i)=>z>ground[i][2]))continue;
  const rel=ground.map(([u,v,z],i)=>i===ground.length-1&&m.shift?[u+m.shift[0],v+m.shift[1],z]:[u,v,z]);
  const shape=rel.map(([u,v],i)=>[u,v,m.z[i]]);
  waterFacets(mesh,x,y,shape,rel,0,[],reliefVertical(s),true,0,true);
 }
 return mesh;
}
function paintWaterEndpoints(s,p,region,batch,native,heads,corners,prior,seen,time,loaded,fineSquares){
 const snow=new RealmMesh(),pairs=new Map();
 let changed=false,wetNow=false;
 snow.layer=1;
 const priorPhase=prior?waterBlend(time,prior.start,prior.duration):1;
 const head=(x,y)=>{
  const id=cellKey(x,y);
  if(!heads.has(id))heads.set(id,waterRenderHead(s,x,y,tileElevation(s,x,y)));
  return heads.get(id);
 };
 const corner=(x,y)=>{
  const id=cellKey(x,y);
  if(!corners.has(id))corners.set(id,joinedWaterCorner(s,x,y,head));
  return corners.get(id);
 };
 const [bx,by]=batch.split(',').map(Number);
 const x0=Math.max(region.x-region.r,bx*WATER_BATCH),y0=Math.max(region.y-region.r,by*WATER_BATCH);
 const x1=Math.min(region.x+region.r,(bx+1)*WATER_BATCH-1),y1=Math.min(region.y+region.r,(by+1)*WATER_BATCH-1);
 const tide=tideLevel(s),vertical=reliefVertical(s);
 // A charted, deep offshore 12×12 batch has no shoreline or sparse
 // props to resolve. Use shared four-wide hex terrain there, not a
 // screenful of small polygons. Shores, waves near shore, and old ice
 // always take the fine route. Never extend a patch into uncharted sea.
 let open=s.fineWaterVersion===1&&!!native&&x1-x0+1>=6&&y1-y0+1>=6&&
   Math.max(Math.abs((x1+x0)/2-region.x),Math.abs((y1+y0)/2-region.y))>=10;
 if(open)for(let y=y0;open&&y<=y1;y++)for(let x=x0;open&&x<=x1;x++){
  const id=cellKey(x,y);
  if(native.get(id)!=='ocean'||!loaded(x,y)||fineSquares.has(id)||s.snowWater?.[id]||
     tileElevation(s,x,y)>tide-.38){open=false;break;}
  if(!fineWaterParentCells(x,y).every(c=>chartedHex(p,c.q,c.r))){open=false;break;}
 }
 if(open){
  for(const [i,poly] of oceanBatchPolygons(x0,y0,x1+1,y1+1).entries()){
   const center=[poly.reduce((n,v)=>n+v[0],0)/poly.length,poly.reduce((n,v)=>n+v[1],0)/poly.length];
   const points=[...poly,center],ground=points.map(([x,y])=>[x,y,Math.min((tide-.16)*vertical,reliefHeight(s,x,y))]);
   const key='o:'+i,to={z:points.map(([x,y])=>(tide+fineOceanCrest(s,x,y))*vertical)};
   const old=prior?.pairs.get(key),from=old?sampleBetween(old.from,old.to,priorPhase):to;
   pairs.set(key,{x:center[0],y:center[1],ground,from,to});
   if(!fluidEqual(from,to))changed=true;
  }
  return {snow,pairs,changed,wetNow:!!pairs.size};
 }
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const id=cellKey(x,y),t=native?.get(id),n=s.fineSnowVersion===1?0:s.snowWater?.[id]??0,old=prior?.pairs.get(id);
  const fineHere=s.fineWaterVersion===1;
  if((t===undefined&&!s.voxelWater?.[id]&&!s.waterFeeds?.[id]&&!n&&!old&&!fineSquares.has(id)&&!fineSquares.has('old:'+id))||!loaded(x,y)||!explored(p,x,y))continue;
  let shape=fineHere?null:waterDiamond(s,x,y,head,corner);
  if(fineHere){
   for(const c of fineWaterParentCells(x,y)){
    if(!chartedHex(p,c.q,c.r))continue;
    const k='f:'+c.id,earlier=prior?.pairs.get(k);
    const next=fineWaterRelief(s,c.q,c.r,heads);
    if(!next.shape&&!earlier)continue;
    if(next.ice&&next.shape){
     for(let i=0;i<6;i++){
      const a=next.shape[i],b=next.shape[(i+1)%6],z=next.shape[6];
      snow.tri([a[0],a[1],Math.max(a[2],next.ground[i][2])+.012],
       [b[0],b[1],Math.max(b[2],next.ground[(i+1)%6][2])+.012],
       [z[0],z[1],z[2]+.012],i%2?'#99bbc8':'#a3c5cf');
     }
     wetNow=true;
     continue;
    }
    const to=fluidSample(s,x,y,next.ground,next.shape);
    let from=earlier?sampleBetween(earlier.from,earlier.to,priorPhase):
     seen?.(x,y)&&next.shape?{z:next.ground.map(p=>p[2])}:to;
    // On excavation, carry depth over to the new bed instead of leaving
    // a floating rim where the old bank was. A newly wet rim begins at
    // the bed, never below it, even during repeated partial blends.
    if(earlier&&next.shape&&next.ground.some((p,i)=>earlier.ground[i][2]!==p[2]||from.z[i]<p[2]&&to.z[i]>p[2])){
     from={...from,z:from.z.map((v,i)=>{
      const bed=next.ground[i][2],prev=earlier.ground[i][2];
      return to.z[i]>bed?bed+Math.max(0,v-prev):Math.min(v,bed);
     })};
    }
    // Neighboring cells can begin a transition on different ticks.
    // Weld their starting heights as well as the target where wet
    // triangles meet. The shared cache spans batches in this rebuild.
    if(next.shape&&from!==to&&t!=='ocean'){
     let copy;
     for(let i=0;i<6;i++){
      const [u,v,bed]=next.ground[i];
      if(to.z[i]<=bed)continue;
      const key='rim:'+Math.round(u*4)+','+Math.round(v*12/Math.sqrt(3))+'/'+to.z[i];
      if(!corners.has(key))corners.set(key,from.z[i]);
      else if(corners.get(key)!==from.z[i]){
       copy??=from.z.slice();copy[i]=corners.get(key);
      }
     }
     if(copy)from={...from,z:copy};
    }
    if(next.shape||from.z.some((v,i)=>v>next.ground[i][2])){
     pairs.set(k,{x,y,from,to,ground:next.ground});
     if(!fluidEqual(from,to))changed=true;
     if(next.shape)wetNow=true;
    }
   }
  }
  if(!fineHere&&(shape||old)){
   const ground=reliefDiamond(s,x,y),to=fluidSample(s,x,y,ground,shape);
   const from=old?sampleBetween(old.from,old.to,priorPhase):
    seen?.(x,y)&&shape?{z:ground.map(p=>p[2]-DRY_GAP)}:to;
   if(shape||from.z.some((z,i)=>z>ground[i][2])){
    pairs.set(id,{x,y,from,to,ground});
    if(!fluidEqual(from,to))changed=true;
    if(shape)wetNow=true;
   }
  }
  if(!n||shape)continue;
  // Each winter drift follows a hex footprint and drapes its rim over
  // the actual ground. Keep snow visually above ice but not liquid.
  for(const h of settledSnowHexes(x,y,n)){
   if(!chartedHex(p,h.q,h.r))continue;
   const water=pairs.get('f:'+h.key);
   if(water&&water.to.z.some((z,i)=>z>water.ground[i][2]+.012))continue;
   const rim=h.corners.map(v=>[v.x,v.y,reliefHeight(s,v.x,v.y)+.017]);
   const tip=[h.x,h.y,reliefHeight(s,h.x,h.y)+Math.min(.071,.018+n*.0035)];
   for(let i=0;i<6;i++)snow.tri(rim[i],rim[(i+1)%6],tip,i%2?'#d6e3e3':'#baccd3');
  }
 }
 return {snow,pairs,changed,wetNow};
}
function sameWaterBatch(a,b){
 if(a.pairs.size!==b.pairs.size)return false;
 for(const [id,v] of a.pairs){
  const next=b.pairs.get(id);
  if(!next||!fluidEqual(v.to,next.to)||v.ground.some((q,i)=>q[2]!==next.ground[i][2]))return false;
 }
 return true;
}

// Local free surface. Particle positions persist across mesh rebuilds.
// Only the physics bank can wet new terrain. Reconstruct optical thickness,
// curvature and entrained air with a compact density kernel at 8 samples/tile.
import {particleForce3} from './fine-water.mjs';
import {fineGroundHeight as surfaceBed,wallBlocks as surfaceWall} from './world.mjs';
const patchSize=192;
export function particleSurface(){
 const N=patchSize,field=new Uint8Array(N*N*4),density=new Float32Array(N*N),air=new Float32Array(N*N);
 const cells=new Map(),pool=[],jets=[],credits=new Map(),bins=new Map(),next=new Int32Array(4096);
 const key=(q,r)=>q+65536*r;
 let seed=1723,impacts=0;
 const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 let then=-Infinity,ox=0,oy=0,previousSeed,previousHandheld;
 let wallBank,wallRev,hasWalls=false;
 return (s,packets,eye,time,vertical,handheld=false)=>{
  if(time>=then&&time-then<1/(handheld?15:pool.length>1600?16:30)-.0001&&s.seed===previousSeed&&handheld===previousHandheld)return;
  const sampleLimit=handheld?1536:4096;
  if(wallBank!==s.walls||wallRev!==s.mapRevision){wallBank=s.walls;wallRev=s.mapRevision;hasWalls=!!Object.keys(wallBank??{}).length;}
  const dt=Math.max(.001,Math.min(.065,time-then));
  if(time<then||s.seed!==previousSeed){pool.length=jets.length=impacts=0;credits.clear();}
  then=time;previousSeed=s.seed;previousHandheld=handheld;
  ox=Math.floor(eye.x)-12;oy=Math.floor(eye.y)-12;
  cells.clear();
  for(const [batch,chunk] of packets){
   const [bx,by]=batch.split(',').map(Number);
   if(bx*12>ox+24||by*12>oy+24||bx*12<ox-12||by*12<oy-12)continue;
   for(const [id,p] of chunk.pairs){
    if(id[0]!=='f')continue;
    const [x,y,z]=p.ground[6],h=p.to.z[6];
    if(h<=z||x<ox+.35||y<oy+.35||x>=ox+23.65||y>=oy+23.65)continue;
    const [q,r]=terrainHex(x,y),m=s.waterMotion?.[cellKey(p.x,p.y)];
    const flow=m?.flow??0;
    cells.set(key(q,r),{x,y,q,r,h:h/vertical,floor:z/vertical,u:(m?.x||0)*flow*2,v:(m?.y||0)*flow*2,
     foam:m?.foam||0,count:0});
   }
  }
  const at=(x,y)=>cells.get(key(...terrainHex(x,y)));
  const normalTarget=cells.size>1900?1:cells.size>1250?2:3;
  // Phone samples are spread over the entire patch rather than starving
  // later cells; use the same texture/mesh and normalize density.
  const average=handheld?Math.min(normalTarget,sampleLimit/Math.max(1,cells.size)):normalTarget;
  const wanted=c=>Math.floor(average)+Number(handheld&&((Math.imul(c.q,0x9e3779b1)^Math.imul(c.r,0x85ebca77))>>>0)/4294967296<average%1);
  let n=0;
  for(const p of pool){
   const c=at(p.x,p.y);
   if(!c||n>=sampleLimit||c.count>=(handheld?Math.ceil(average)+1:cells.size>1250?2:5))continue;
   c.count++;pool[n++]=p;
  }
  pool.length=n;
  for(const c of cells.values()){
   let gx=0,gy=0;
   for(const [dq,dr] of snowHexNeighbors){
    const b=cells.get(key(c.q+dq,c.r+dr));
    if(!b)continue;
    const g=Math.max(-.24,Math.min(.24,c.h-b.h));
    gx+=g*(b.x-c.x);gy+=g*(b.y-c.y);
   }
   c.u+=gx*7;c.v+=gy*7;
   const target=wanted(c);
   // Resample only depleted patches, keeping particles free to compress.
   if(c.count<target)for(let j=c.count;j<target&&pool.length<sampleLimit;j++){
    const a=c.q*1.34+c.r*.73+j*2.094;
    pool.push({x:c.x+.146*Math.cos(a),y:c.y+.146*Math.sin(a),vx:c.u,vy:c.v,z:c.h-Math.min(.32,c.h-c.floor)*(j+.35)/target,vz:0,f:c.foam});
   }
  }
  // Resolve the same three-axis kernel on the visible body. Clients
  // reconstruct from the received wet cells instead of streaming particles.
  const sub=Math.ceil(dt/.024),ds=dt/sub;
  for(let step=0;step<sub;step++){
   bins.clear();
   for(let i=0;i<pool.length;i++){
    const p=pool[i],c=at(p.x,p.y);
    if(!c)continue;
    const d=Math.max(.005,c.h-c.floor);
    const support=Math.min(1.55,Math.max(0,(c.h-p.z)/Math.min(.12,d*.55)));
    p.ax=(c.u-p.vx)*5;p.ay=(c.v-p.vy)*5;
    p.az=-9.81+9.81*support-p.vz*3;p.rho=0;
    const k=Math.floor((p.x-ox)*2.5)+64*Math.floor((p.y-oy)*2.5);
    for(let y=k-64;y<=k+64;y+=64)for(let b=y-1;b<=y+1;b++){
     for(let j=bins.get(b)??-1;j>=0;j=next[j]){
      const a=pool[j],dx=p.x-a.x,dy=p.y-a.y,dz=p.z-a.z;
      if(dx*dx+dy*dy+dz*dz>=.16)continue;
      particleForce3(p,a,dx,dy,dz,.4);particleForce3(a,p,-dx,-dy,-dz,.4);
     }
    }
    next[i]=bins.get(k)??-1;bins.set(k,i);
   }
   for(const p of pool){
    const f=ds/(1+p.rho);
    p.vx+=f*p.ax;p.vy+=f*p.ay;p.vz+=f*p.az;
    const speed=Math.hypot(p.vx,p.vy),travel=ds*Math.min(1,3/(speed||1));
    const x=p.x+p.vx*travel,y=p.y+p.vy*travel,c=at(x,y),old=at(p.x,p.y);
    if(c&&c.floor<p.z+.07&&(!hasWalls||!surfaceWall(s,(x+p.x)*.5,(y+p.y)*.5,.06))){
     p.x=x;p.y=y;
    }else{p.vx*=-.3;p.vy*=-.3;}
    p.z+=p.vz*ds;
    const bed=at(p.x,p.y)?.floor??old.floor;
    if(p.z<bed){p.z=bed;p.vz=Math.max(0,-p.vz*.18);}
    p.f=Math.min(1,Math.max(p.f*(1-ds*1.8),c?.foam||0,(speed-1.25)*.15,0));
   }
  }
  // Open boundaries emit free jets only across a wet, descending face.
  // The flow already debited by the authority is sampled at sub-hex scale.
  let sources=0;
  for(const c of cells.values()){
   if(c.h-c.floor<.003||sources>=24)continue;
   let dx=0,dy=0,drop=0;
   for(const [dq,dr] of snowHexNeighbors){
    let b=cells.get(key(c.q+dq,c.r+dr));
    if(!b){
     // A ballistic stream can clear the first dry hex. Require a wet
     // landing farther down the same slope and a clear, charted lip.
     const landing=cells.get(key(c.q+2*dq,c.r+2*dr))??cells.get(key(c.q+3*dq,c.r+3*dr));
     if(!landing||c.h-landing.h<.6)continue;
     const {x,y}=hexCenter(c.q+dq,c.r+dr,TERRAIN_HEX_RADIUS);
     const floor=surfaceBed(s,x,y);
     b={x,y,h:floor,floor};
    }
    if(c.h-b.h<.48||c.floor-b.floor<.45)continue;
    if(hasWalls&&surfaceWall(s,(c.x+b.x)*.5,(c.y+b.y)*.5,.25))continue;
    dx+=b.x-c.x;dy+=b.y-c.y;drop=Math.max(drop,c.h-b.h);
   }
   const d=Math.hypot(dx,dy);if(!d)continue;
   dx/=d;dy/=d;sources++;
   const velocity=Math.min(3.1,.84+Math.sqrt(19.62*Math.min(.26,c.h-c.floor))+.32*Math.min(1,drop));
   const rate=Math.min(150,60+900*(c.h-c.floor));
   let carry=(credits.get(key(c.q,c.r))??0)+rate*dt;
   for(;carry>=1&&jets.length<1024;carry--){
    const offset=(random()-.5)*.56,v=velocity*(.75+.42*random()),side=(random()-.5)*.24;
    const x=c.x+.14*dx-offset*dy,y=c.y+.14*dy+offset*dx;
    jets.push({source:key(c.q,c.r),dirX:dx,dirY:dy,x,y,z:c.h+.01+random()*.04,vx:v*dx-side*dy,vy:v*dy+side*dx,vz:random()*.36,age:0,spray:false,
     width:.033+random()*.044,ink:Math.floor(random()*5)});
   }
   credits.set(key(c.q,c.r),carry%1);
  }
  if(credits.size>150)credits.clear();
  for(let step=0;step<sub;step++){
   bins.clear();
   for(let i=0;i<jets.length;i++){
    const p=jets[i];p.ax=p.ay=p.az=p.rho=0;
    if(p.spray)continue;
    const k=Math.floor((p.x-ox)*6)+256*Math.floor((p.y-oy)*6)+65536*Math.floor(p.z*6);
    for(let z=k-65536;z<=k+65536;z+=65536)for(let y=z-256;y<=z+256;y+=256)for(let b=y-1;b<=y+1;b++){
     for(let j=bins.get(b)??-1;j>=0;j=next[j]){
      const a=jets[j],dx=p.x-a.x,dy=p.y-a.y,dz=p.z-a.z;
      particleForce3(p,a,dx,dy,dz,.145);particleForce3(a,p,-dx,-dy,-dz,.145);
     }
    }
    next[i]=bins.get(k)??-1;bins.set(k,i);
   }
   let keep=0;
   for(const p of jets){
    p.age+=ds;if(p.age>1.85)continue;
    const f=.29*ds/(1+p.rho);
    p.vx+=p.ax*f;p.vy+=p.ay*f;p.vz+=p.az*f-9.81*ds;
    const x=p.x+p.vx*ds,y=p.y+p.vy*ds;
    if(hasWalls&&surfaceWall(s,x,y,.07))continue;
    p.x=x;p.y=y;p.z+=p.vz*ds;
    const c=at(x,y),bed=surfaceBed(s,x,y),hit=Math.max(bed,c?.h??-Infinity);
    if(p.z<hit&&p.age>.085){
     if(p.spray||p.vz>-.75)continue;
     if(c)c.impact=1;
     impacts++;
     const angle=random()*6.283,speed=Math.min(2,-p.vz*.31)*random();
     p.z=hit+.012;p.vx=Math.cos(angle)*speed;p.vy=Math.sin(angle)*speed;
     p.vz=Math.min(2.5,-p.vz*(.09+random()*.29));p.width*=.32;p.spray=true;
    }
    jets[keep++]=p;
   }
   jets.length=keep;
  }
  density.fill(0);air.fill(0);
  for(const p of pool){
   const c=at(p.x,p.y);
   if(c?.impact)p.f=1;
   const thickness=Math.max(.2,Math.min(1.65,1+(p.z-c.h+Math.min(.12,(c.h-c.floor)*.55))*2.5));
   const u=(p.x-ox)*8-.5,v=(p.y-oy)*8-.5;
   for(let j=Math.max(0,Math.ceil(v-3));j<=Math.min(N-1,v+3);j++){
    for(let i=Math.max(0,Math.ceil(u-3));i<=Math.min(N-1,u+3);i++){
     const w=1-((i-u)**2+(j-v)**2)/9;
     if(w<=0)continue;
     const a=j*N+i,w3=w*w*w;
     density[a]+=w3*thickness;air[a]+=w3*p.f;
    }
   }
  }
  const base=cells.size>1900?.51:cells.size>1250?1.02:1.46;
  const gain=handheld?Math.min(4,normalTarget/Math.max(.25,average)):1;
  for(let i=0;i<N*N;i++){
   const h=density[i]*gain,w=Math.min(1,h*2);
   field[i*4]=Math.min(255,Math.max(0,128+58*(h-base)*w));
   field[i*4+1]=Math.min(255,air[i]*gain*142);
   field[i*4+2]=Math.min(255,h*118);
   field[i*4+3]=255;
  }
  return {field,ox,oy,count:pool.length,jets,impacts,sources};
 };
}

export function waterDrawCache(backend){
 const simulate=particleSurface();
 let spray=[];
 const palette=['#469eaf','#66b8c2','#88ced2','#ace2de','#539fac'];
 function drawJets(mesh,vertical){
  const before=mesh.layer;mesh.layer=3;
  // Reconstruct continuous strips from successive groups in a jet.
  // The centerline, width and termination follow the simulated particles.
  const strands=new Map();
  for(const p of spray){
   if(p.spray)continue;
   let group=strands.get(p.source);
   if(!group)strands.set(p.source,group=[]);
   group.push(p);
  }
  for(const group of strands.values()){
   if(group.length<2)continue;
   const tip=group[0],dx=tip.dirX,dy=tip.dirY;
   let prior=null;
   for(let t=0;t<tip.age+.052;t+=.042){
    let x=0,y=0,z=0,w=0;
    for(const p of group){
     const k=Math.max(0,1-Math.abs(t-p.age)/.099)**2;
     x+=k*p.x;y+=k*p.y;z+=k*p.z;w+=k;
    }
    if(w<.04){prior=null;continue;}
    x/=w;y/=w;z/=w;
    if(t<.085){
     const start=1-t/.085;
     x-=dx*.21*start;y-=dy*.21*start;z-=.028*start;
    }
    const rad=Math.min(.315,.178+.035*w);
    const row=[];
    for(let j=0;j<=5;j++){
     const side=(j*.4-1)*rad,round=.067*(1-(side/rad)**2);
     row.push([x-dy*side+dx*round,y+dx*side+dy*round,(z+round*Math.max(0,1-3*t))*vertical]);
     if(prior&&j){
      const ink=['#498d99','#5caebe','#75c0c6','#63b3c1','#4b99a9'][j-1];
      mesh.tri(prior[j-1],prior[j],row[j],ink);
      mesh.tri(prior[j-1],row[j],row[j-1],ink);
     }
    }
    prior=row;
   }
  }
  for(const p of spray){
   if(!p.spray&&p.ink===0)continue;
   const w=p.width*(p.spray?.78:.38),l=p.spray?.009:.024;
   const ox=p.spray?0:p.dirX*.035,oy=p.spray?0:p.dirY*.035;
   const dx=p.vx*l,dy=p.vy*l,dz=p.vz*l*vertical,z=p.z*vertical;
   const color=p.spray?'#d8f5ef':palette[p.ink];
   const a=[p.x+ox-dx,p.y+oy-dy,z-dz],b=[p.x+ox+w,p.y+oy-w,z];
   const c=[p.x+ox+dx,p.y+oy+dy,z+dz],d=[p.x+ox-w,p.y+oy+w,z];
   mesh.tri(a,b,c,color);mesh.tri(a,c,d,color);
  }
  mesh.layer=before;
 }
 const uploaded=new Set(),snowDrawn=new Set(),active=new Map(),packets=new Map();
 let fresh=new Set(),view=new Map(),region=null,prevSight=()=>false;
 let fixed=new Map(),marine=new Set(),seenView=null,loadedBatches=new Set();
 let sampleStamp=null,physicalStamp=null,physicalBanks=null,motionStamp=null,sampleView=null,fineSquares=new Set(),recentFine=new Set(),renderBeat=0;
 const deferred=new Map(),drawnAt=new Map(),physicalDirty=new Set();
 let prevPhysical=new Map(),prevMotion=new Map(),version=null,seenTide=null,lastTime=null,lastSpill=null;
 let motionAt=null,volumeAt=null,lastMotion=null,lastVolume=null,motionCadence=0,volumeCadence=0;
 const at=(map,x,y)=>map.get(cellKey(Math.floor(x/RELIEF_BATCH),Math.floor(y/RELIEF_BATCH)))?.covers(x,y)??false;
 return {backend,drawJets,stream(next,nextView){
   const old=view;
   view=new Map(nextView);region=next;loadedBatches=new Set([...view.values()].map(q=>waterBatch(q.x,q.y)));
   prevSight=(x,y)=>at(old,x,y);
   const changed=(q,prior)=>{
    if(!q.wet&&!prior?.wet)return;
    if(q.wet===prior?.wet&&q.groundStamp===prior.groundStamp&&q.land===prior.land)return;
    // A 4×4 section belongs to one 12×12 GPU fluid batch. The canonical
    // simulation heads, not the loaded graphics neighbors, define corners.
    fresh.add(waterBatch(q.x,q.y));
   };
   for(const [id,q] of old)if(!view.has(id))changed(q,null);
   for(const [id,q] of view)if(old.get(id)!==q)changed(q,old.get(id));
   // Native beds are streamed with their charted terrain; live volumes
   // still come from the same, independent global water simulation.
   fixed=new Map();marine=new Set();
   for(const q of view.values())for(const {x,y,t,tidal} of q.scenery.native){
    const b=waterBatch(x,y);
    if(!fixed.has(b))fixed.set(b,new Map());
    fixed.get(b).set(cellKey(x,y),t);
    if(tidal)affectWaterBatches(marine,x,y);
   }
  },
  clear(){
   for(const b of uploaded){backend.setWater(b,null);backend.setFluid?.(b,null);}
   for(const b of snowDrawn)backend.setWater(b+'/snow',null);
   drawnAt.clear();deferred.clear();physicalDirty.clear();
  },update(s,p,time,cam,position=p){
  if(!region)return;
  const eye=cam.spectator?cam:position,r=cam.handheld?15:21;
  const distances=new Map();
  const gap=b=>{
   let d=distances.get(b);if(d!==undefined)return d;
   const [x,y]=b.split(',').map(Number),a=x*WATER_BATCH,o=y*WATER_BATCH;
   d=Math.max(a-eye.x,eye.x-a-WATER_BATCH,0)**2+Math.max(o-eye.y,eye.y-o-WATER_BATCH,0)**2;
   distances.set(b,d);return d;
  };
  const near=b=>s.fineWaterVersion!==1||gap(b)<=r*r;
  if(deferred.size)for(const [id,job] of deferred){
   if(physicalDirty.has(id)||job.next<=time||near(id)||!loadedBatches.has(id)){fresh.add(id);deferred.delete(id);}
  }
  const tide=Math.round(tideLevel(s)*48),rev=s.waterRevision??0,motion=s.waterMotionRevision??0;
  const nextVersion=tide+'/'+rev+'/'+motion;
  if(version!==nextVersion||fresh.size||sampleView!==view){
   const packetChange=version!==nextVersion,spill=s.waterSpillRevision??0,fast=lastSpill!==null&&lastSpill!==spill;
   let duration=waterBlendDuration(time,lastTime);
   if(s.waterFlowPace===2){
    const crest=lastMotion!==motion;
    const observed=crest?waterTravelDuration(time,motionAt,motionCadence,.56):waterTravelDuration(time,volumeAt,volumeCadence,.24);
    duration=observed.duration;
    if(crest){lastMotion=motion;motionAt=time;motionCadence=observed.cadence;}
    if(lastVolume!==rev){
     lastVolume=rev;
     volumeCadence=waterTravelDuration(time,volumeAt,volumeCadence,.24).cadence;
     volumeAt=time;
    }
   }
   if(s.fineWaterVersion===1)duration=Math.min(.23,duration);
   if(fast)duration=Math.min(.095,duration);
   const dirty=fresh;fresh=new Set();
   const seen=seenView===view?(x,y)=>at(view,x,y):prevSight;seenView=view;
   if(packetChange){
    version=nextVersion;lastTime=time;lastSpill=spill;
    if(seenTide!==tide){for(const b of marine)dirty.add(b);seenTide=tide;}
   }
   if(sampleStamp!==nextVersion||sampleView!==view){
    const changedView=sampleView!==view,sampled=(x,y)=>at(view,x,y);
    const touched=(id,physical)=>{const xy=id.split(',').map(Number);affectWaterBatches(dirty,...xy);if(physical)affectWaterBatches(physicalDirty,...xy);};
    const compare=(old,next,physical=false)=>{
     for(const [id,v] of next)if(old.get(id)!==v)touched(id,physical);
     for(const id of old.keys())if(!next.has(id))touched(id,physical);
    };
    // Physical volume is revision tracked independently of crest/foam.
    // Keep the same dirty-batch comparisons, but don't re-enumerate all
    // streamed inventory/voxel/river cells on every wave publication.
    const newPhysical=[rev,s.fineWaterVersion??0,s.snowTerrainVersion??0].join('/');
    const banks=[s.voxelWater,s.waterFeeds,s.waters,s.snowWater,s.fineWater];
    if(changedView||physicalStamp!==newPhysical||!physicalBanks||banks.some((bank,i)=>bank!==physicalBanks[i])){
     const signatures=new Map(),nextFine=new Set();
     for(const bank of banks.slice(0,4)){
      if(!bank)continue;
      for(const [id,v] of Object.entries(bank)){
       const [x,y]=id.split(',').map(Number);if(!sampled(x,y))continue;
       signatures.set(id,(signatures.get(id)??'')+'/'+(typeof v==='number'?v:v?.used??0));
      }
     }
     if(s.fineWaterVersion===1){
      const {x,y,r}=region;
      for(const row of fineWaterView(s,x-r-1,y-r-1,x+r+1,y+r+1)){
       if(!sampled(row.x,row.y))continue;
       nextFine.add(row.key);
       let stamp=signatures.get(row.key)??'';
       for(const k of row.ids)stamp+='/'+k+':'+s.fineWater[k];
       signatures.set(row.key,stamp);
      }
      for(const id of recentFine)if(!nextFine.has(id))nextFine.add('old:'+id);
     }
     compare(prevPhysical,signatures,true);prevPhysical=signatures;
     recentFine=new Set([...nextFine].filter(id=>!id.startsWith('old:')));fineSquares=nextFine;
     physicalStamp=newPhysical;physicalBanks=banks;
    }else if(fineSquares.size!==recentFine.size){fineSquares=recentFine;}
    if(changedView||motionStamp!==motion){
     const motions=new Map();
     for(const [id,m] of Object.entries(s.waterMotion??{})){
      if(!Number.isFinite(m.crest)||!m.crest&&!m.foam)continue;
      if(sampled(...id.split(',').map(Number)))motions.set(id,[m.crest,m.foam,m.flow,m.x,m.y].join('|'));
     }
     compare(prevMotion,motions);prevMotion=motions;motionStamp=motion;
    }
    sampleStamp=nextVersion;sampleView=view;
   }
   const heads=new Map(),corners=new Map();
   const priority=[],far=[];
   for(const b of dirty){
    const lag=deferred.get(b);
    if(!physicalDirty.has(b)&&packets.has(b)&&loadedBatches.has(b)&&!near(b)&&lag?.next>time)continue;
    (near(b)?priority:far).push(b);
   }
   // Volume edits update the entire affected neighborhood ahead of mere
   // crest animation. Several adjacent GPU batches share one authoritative
   // sample cache and interpolation clock; no .32s crest throttle for floods.
   const rank=(a,b)=>Number(physicalDirty.has(b))-Number(physicalDirty.has(a))||gap(a)-gap(b);
   priority.sort(rank);far.sort(rank);
   const jointNear=!!backend.particleField,focusRadius=cam.handheld?10:14;
   const focus=jointNear?priority.filter(b=>physicalDirty.has(b)&&gap(b)<=focusRadius**2):[];
   const focusSet=new Set(focus);
   const rest=priority.filter(b=>!focusSet.has(b));
   // Preserve one distant slot when a sustained local river is busy.
   if(far.length&&(focus.length||rest.length>1)&&renderBeat++%3===0){if(focus.length>2)focus.splice(2,0,far.shift());else rest.splice(1,0,far.shift());}
   const queue=[...focus,...rest,...far];
   const volumeWork=queue.some(b=>physicalDirty.has(b));
   const low=cam.handheld||!backend.setFluid;
   let builds=0;const workStart=performance.now(),limit=volumeWork?(low?4:8):(low?3:5),slice=volumeWork?(low?4.1:6.1):3.4;
   for(const b of queue){
    const existing=packets.get(b),close=near(b),builtAt=drawnAt.get(b),physical=physicalDirty.has(b);
    if(!physical&&s.fineWaterVersion===1&&existing&&!close&&loadedBatches.has(b)&&builtAt!==undefined&&time-builtAt<.32){
     deferred.set(b,{next:builtAt+.32});continue;
    }
    if(s.fineWaterVersion===1&&(builds>=limit||builds>=(volumeWork?3:2)&&performance.now()-workStart>slice)){fresh.add(b);continue;}
    builds++;deferred.delete(b);physicalDirty.delete(b);
    if(loadedBatches.has(b))drawnAt.set(b,time);else drawnAt.delete(b);
    const [bx,by]=b.split(',').map(Number).map(v=>v*WATER_BATCH);
    const f=region.mist;
    if(!loadedBatches.has(b)||f&&!fogRectangle({...f,x:f.sx,y:f.sy,outer:f.outer+8},bx,by,bx+WATER_BATCH,by+WATER_BATCH)){
     packets.delete(b);active.delete(b);uploaded.delete(b);
     backend.setWater(b,null);backend.setFluid?.(b,null);
     if(snowDrawn.delete(b))backend.setWater(b+'/snow',null);
     continue;
    }
    const built=paintWaterEndpoints(s,p,region,b,fixed.get(b),heads,corners,existing,seen,time,(x,y)=>at(view,x,y),fineSquares);
    if(built.snow.values.length||snowDrawn.has(b)){
     backend.setWater(b+'/snow',built.snow);
     if(built.snow.values.length)snowDrawn.add(b);else snowDrawn.delete(b);
    }
    if(!built.pairs.size){packets.delete(b);active.delete(b);if(uploaded.delete(b)){backend.setWater(b,null);backend.setFluid?.(b,null);}continue;}
    // Camera and fog updates may reselect batches, but must not reset
    // unchanged water's interpolation or use the opaque scenery shader.
    if(existing&&sameWaterBatch(existing,built)&&!(focusSet.has(b)&&existing.duration&&time-existing.start<existing.duration))continue;
    const q={...built,start:time,duration:built.changed&&close?(physical?Math.min(duration,.105):backend.particleField&&gap(b)<=25?Math.min(duration,.105):duration):0};packets.set(b,q);uploaded.add(b);
    if(backend.setFluid){
     backend.setFluid(b,packFluid(q.pairs),q.start,q.duration,!q.wetNow);
    }else if(q.duration&&(active.has(b)||active.size<8)){
     active.set(b,{q,step:-1});
    }else{
     active.delete(b);backend.setFluid?.(b,null);backend.setWater(b,bakeFluid(s,q.pairs,1));
    }
   }

  }
  if(backend.particleField&&packets.size){
   const patch=simulate(s,packets,eye,time/REALM_PLAY_RATE,reliefVertical(s),!!cam.handheld);
   if(patch){spray=patch.jets;backend.particleField(patch);}
  }else{
   spray=[];
  }
  // Software-only fallback: up to eight locally changing batches, sampled at
  // ~16 Hz. GPU batches need only a single phase uniform at display refresh.
  for(const [b,a] of active){
   const phase=waterBlend(time,a.q.start,a.q.duration),step=Math.floor((time-a.q.start)*(s.waterFlowPace===2?24:16));
   if(step===a.step&&phase!==1)continue;
   backend.setWater(b,bakeFluid(s,a.q.pairs,phase));a.step=step;
   if(phase===1)active.delete(b);
  }
  for(const [b,q] of packets){
   if(q.wetNow||waterBlend(time,q.start,q.duration)<1)continue;
   packets.delete(b);active.delete(b);uploaded.delete(b);
   backend.setWater(b,null);backend.setFluid?.(b,null);
  }
 }};
}
// Keep snow in its own opaque, streamed batch. Rebuilding an altered
// surface does not repack the terrain, scenery, or animated liquid below.
function voxelSnowDrawCache(backend){
 let sources=new Map(),physical=null,sight=null,world=null,hero=null,stamp='',fog='',revision=null,water=null,waterAt=0,dirty=new Set(),index=new Map();
 const drawn=new Map();
 const key=(x,y)=>cellKey(Math.floor(x/RELIEF_BATCH),Math.floor(y/RELIEF_BATCH));
 const cellId=(q,r)=>q+','+r;
 const chart=(p,q,r)=>chartedHex(p,q,r);
 
 const clear=()=>{
  for(const id of drawn.keys())backend.setWater('voxel-snow:'+id,null);
  drawn.clear();index.clear();dirty.clear();
 };
 return {clear,update(s,p,cam,frame){
  if(s!==world||p!==hero){
   clear();sources=new Map();physical=null;sight=null;stamp=fog='';revision=water=null;waterAt=0;world=s;hero=p;
  }
  if(s.fineSnowVersion!==1){if(drawn.size)clear();return;}
  const snow=s.fineSnow;
  const fresh=frame.active;
  const newFog=fogStamp(cam.mist),mapRev=[s.mapRevision??0,s.geology?.revision??0,p.fogRevision??0,newFog].join('/');
  const snowRev=(s.fineSnowRevision??0)+'/'+(s.snowDriftsVersion??0)+'/'+(s.snowTerrainVersion??0),waterRev=s.waterRevision??0,now=performance.now();
  const reindex=snow!==physical||snowRev!==revision,waterUpdate=water!==waterRev&&now-waterAt>=82;
  if(reindex){
   // Work once per deposited/cleared revision, not per draw or per
   // terrain batch. A camera move traverses only loaded batch lists.
   sources=new Map();physical=snow;revision=snowRev;
   for(const [id,units] of Object.entries(snow??{})){
    if(!(units>0))continue;
    const [q,r]=id.split(',').map(Number),{x,y}=hexCenterForSnow(q,r),ix=Math.floor(x+1e-9),iy=Math.floor(y+1e-9),batch=key(ix,iy);
    if(!sources.has(batch))sources.set(batch,[]);
    sources.get(batch).push({q,r,ix,iy,units,id});
   }
  }
  if(frame.changed||mapRev!==stamp||reindex||waterUpdate||p.vision!==sight){
   water=waterRev;waterAt=now;sight=p.vision;
   const next=new Map(),frozen=id=>Math.min(0,s.fineWater?.[id]??0);
   for(const [batch,land] of fresh){
    const list=sources.get(batch);
    if(!list)continue;
    const group={ground:land.groundStamp,keys:[],hash:[]};
    for(const {q,r,ix,iy,units,id} of list){
     if(!land.covers(ix,iy)||!chart(p,q,r))continue;
     group.keys.push([q,r]);group.hash.push(q,r,units,frozen(id),s.snowDriftsVersion===1?s.finePackedSnow?.[id]??0:0);
     for(const [u,v] of snowHexNeighbors){
      const id=cellId(q+u,r+v);
      group.hash.push(snow?.[id]??0,frozen(id),s.snowTerrainVersion===1?chart(p,q+u,r+v):0);
     }
    }
    if(group.keys.length)next.set(batch,group);
   }
   for(const [id,group] of next){
    group.stamp=group.ground+'/'+(s.snowDriftsVersion??0)+'/'+(s.snowTerrainVersion??0)+'/'+group.hash.join(',');
    const prior=index.get(id);
    if(!prior||prior.stamp!==group.stamp)dirty.add(id);
   }
   if(mapRev!==stamp){
    // The software backend projects static fog colors into each face.
    // A changed mist origin needs the visible snow reprojected as well.
    if(backend.kind!=='webgl'&&fog!==newFog)
     for(const id of next.keys())dirty.add(id);
   }
   for(const id of drawn.keys())if(!next.has(id)){
    backend.setWater('voxel-snow:'+id,null);drawn.delete(id);dirty.delete(id);
   }
   const rank=id=>{
    const [x,y]=id.split(',').map(Number);
    return (cam.x-(x+.5)*RELIEF_BATCH)**2+(cam.y-(y+.5)*RELIEF_BATCH)**2;
   };
   dirty=new Set([...dirty].filter(id=>next.has(id)).sort((a,b)=>rank(a)-rank(b)));
   index=next;stamp=mapRev;fog=newFog;
  }
  let built=0;
  const clock=performance.now(),sampled=new Map(),sample=(q,r)=>{
   if(!fineSnowUnits(s,q,r)||s.snowTerrainVersion===1&&!chart(p,q,r))return null;
   const id=cellId(q,r);
   if(!sampled.has(id))sampled.set(id,fineSnowSurface(s,q,r));
   return sampled.get(id);
  };
  const see=(x,y)=>explored(p,x,y);
  for(const id of dirty){
   if(built>=4||built>0&&performance.now()-clock>3.6)break;
   const batch=index.get(id);
   if(!batch){dirty.delete(id);continue;}
   const mesh=new RealmMesh();mesh.layer=0;
   const face=poly=>{
    const point=p=>[p.x,p.y,p.z];
    for(let i=1;i+1<poly.length;i++){
     const [a,b,c]=[poly[0],poly[i],poly[i+1]];
     mesh.groundTri(point(a),point(b),point(c),a.ink,b.ink,c.ink);
    }
   };
   for(const [q,r] of batch.keys){
    const entry=fineSnowRelief(s,q,r,sample,see);
    if(!entry)continue;
    for(const poly of entry.top)face(poly);
    for(const poly of entry.sides)face(poly);
   }
   backend.setWater('voxel-snow:'+id,mesh.values.length?mesh:null);
   if(mesh.values.length)drawn.set(id,batch.stamp);else drawn.delete(id);
   dirty.delete(id);built++;
  }
  return drawn.size;
 }};
}
export function realmVisualHeight(s,o,offset=0){
 if(o.boatId&&s.boats?.[o.boatId]){const b=s.boats[o.boatId],deck=boatDeckZ(s,b);if(Number.isFinite(deck))return deck*reliefVertical(s)+offset;}
 if(o.subclassWingLift>0)offset+=Math.min(3,Math.max(0,o.subclassWingLift))*reliefVertical(s);
 if(o.subclassRopeLift>0)offset+=Math.min(8,Math.max(0,o.subclassRopeLift))*reliefVertical(s);
 offset+=(shallowWaterLift(s,o)+realmSwimLift(s,o)-realmSiltDepth(s,o))*reliefVertical(s);
 if(o.chassisRide&&Number.isFinite(o.chassisLift))offset+=Math.min(1.0,Math.max(0,o.chassisLift));
 const rise=o.elementalRise;
 if(rise?.to>s.time&&rise.from<=s.time)offset+=rise.height*Math.sin(Math.PI*(s.time-rise.from)/Math.max(.001,rise.to-rise.from));
 if(o.iceBlock>0&&s.fineWaterVersion===1){
  const surface=fineWaterRelief(s,...terrainHex(o.x,o.y)).shape?.[6]?.[2];
  if(Number.isFinite(surface))return surface+offset;
 }
 const w=o.fortWall&&s.walls?.[o.fortWall];
 if(w){
  const h=reliefHeight(s,w.x,w.y);
  if(o.fortRay){
   const f=Math.min(1,Math.hypot(o.x-o.fortRay.x,o.y-o.fortRay.y)/o.fortRay.run);
   return (h+(o.fortHeight??FORT_DECK))*(1-f)+reliefTravelHeight(s,o.x,o.y)*f+offset;
  }
  if(o.fortRamp!=null&&w.stair){
   const foot=fortStair(w).foot;
   return reliefHeight(s,foot.x,foot.y)*(1-o.fortRamp)+(h+FORT_DECK)*o.fortRamp+offset;
  }
  return h+(o.fortHeight??FORT_DECK)+offset;
 }
 const b=o.inside&&s.buildings[o.inside];
 if(!b&&Number.isFinite(o.excavationZ))return o.excavationZ*reliefVertical(s)+offset;
 return (b?reliefHeight(s,b.x,b.y)+ROOM_HEIGHT*(o.houseHeight??0):reliefTravelHeight(s,o.x,o.y,!!o.bridgeUnder))+offset;
}
function footSurface(s,actor,eye,zoom,height){
 if(actor.livestockMount)return null;
 if(actor.boatId)return ()=>({z:height,tread:false});
 if(realmSiltDepth(s,actor)>0||shallowWaterLift(s,actor)>0||realmSwimLift(s,actor)>0||actor.subclassRopeLift>0)return ()=>({z:height,tread:false});
 if(actor.inside||Number.isFinite(actor.excavationZ))return ()=>({z:height,tread:false});
 const wall=actor.fortWall&&s.walls?.[actor.fortWall];
 const stairs=[...new Set([wall,...nearbyFortWalls(s,actor.x,actor.y)])].filter(w=>w?.stair&&w.walkable&&w.hp!==0).map(w=>{
  const f=fortWallBasis(w),foot=fortStair(w).foot;
  return {f,side:w.stair.side,bottom:reliefHeight(s,foot.x,foot.y),
   top:reliefHeight(s,f.x,f.y)+FORT_DECK,count:zoom>=16&&distance(eye,w)<17?9:5};
 });
 return (x,y)=>{
  for(const {f,side,bottom,top,count} of stairs){
   const dx=x-f.x,dy=y-f.y,out=side*(dx*f.nx+dy*f.ny);
   if(Math.abs(dx*f.ux+dy*f.uy)>FORT_STAIR_WIDTH*.5+.006||out>FORT_STAIR_RUN+.006)continue;
   const lip=FORT_WIDTH*.46;
   if(out<lip-.006){if(wall&&out>=-FORT_WIDTH*.5)return {z:top,tread:true};continue;}
   const step=Math.max(0,Math.min(count-1,Math.floor((out-lip)/(FORT_STAIR_RUN-lip)*count)));
   const center=lip+(step+.5)*(FORT_STAIR_RUN-lip)/count;
   return {z:bottom+(top-bottom)*(1-step/count),tread:true,
    center:[x+f.nx*side*(center-out),y+f.ny*side*(center-out)]};
  }
  return {z:wall&&actor.fortRamp==null?height:reliefTravelHeight(s,x,y,!!actor.bridgeUnder),tread:!!wall};
 };
}
function ring(ctx,q,r,color){
 ctx.lineWidth=2;ctx.strokeStyle=color;ctx.beginPath();ctx.ellipse(q.x,q.y,r,r*.58,0,0,Math.PI*2);ctx.stroke();
}
// Neighboring ground patches share the same corner and color samplers.
// Only explored faces are compiled. New sight or earthwork replaces the
// affected patch, not every landscape buffer in the viewport.
export function createGroundChunks(limit=112){
 let world=null,hero=null;
 const cache=new Map();
 return (s,p,region,c)=>{
  if(s!==world||p!==hero){cache.clear();world=s;hero=p;}
  const terrainGeo=g=>[g?.version,g?.drift,g?.revision];
  const environment=JSON.stringify([s.seed,s.settlementGen,s.basinRelief,s.biomeEcology,s.volumetricTerrainVersion,s.waterVolumeVersion,s.waterBodyVolume,s.waterPacking,terrainGeo(s.geology),
   (s.atlas??[]).map(a=>[a.seed,a.dx,a.dy,a.l,a.t,a.r,a.b,a.west,a.east,a.north,a.south,terrainGeo(a.geology)]),
   c.index,c.blendTo,Math.round(c.blend*12),Math.round(c.snowCover*10)]);
  const {x,y,r}=region,active=new Map();
  let shade;
  for(let cy=Math.floor((y-r)/SIDE);cy<=Math.floor((y+r)/SIDE);cy++)
   for(let cx=Math.floor((x-r)/SIDE);cx<=Math.floor((x+r)/SIDE);cx++){
    const id=cellKey(cx,cy),rows=p.vision[id];
    if(!rows?.some(Boolean))continue;
    const x0=cx*SIDE,y0=cy*SIDE,fog=rows.join(',');
    let entry=cache.get(id);
    if(!entry||entry.rev!==s.mapRevision||entry.env!==environment||entry.fog!==fog){
     // A one-tile halo covers shared corners and the central normals.
     const banks=[s.tileEarth,s.terrainGrade,s.riverBeds,s.sedimentBed,s.footpaths,s.voxelStrata];
     const edits=[];
     for(let j=cy-1;j<=cy+1;j++)for(let i=cx-1;i<=cx+1;i++)edits.push(s.earth?.[cellKey(i,j)]??0);
     if(banks.some(Boolean))for(let v=y0-1;v<=y0+SIDE;v++)for(let u=x0-1;u<=x0+SIDE;u++){
      const key=cellKey(u,v),level=s.tileEarth?.[key]??0;
      const soil=s.voxelStrata?.[key]?.[level],foot=s.footpaths?.[key],bed=s.sedimentBed?.[key],channel=s.riverBeds?.[key],grade=s.terrainGrade?.[key];
      if(level||soil||foot||bed||channel||grade)edits.push(key,level,soil,foot,bed,channel,grade);
     }
     const data=edits.join('|');
     if(!entry||entry.env!==environment||entry.fog!==fog||entry.data!==data){
      const terrainCells=[];
      for(let j=0;j<SIDE;j++){
       const row=rows[j]??0;
       if(!row)continue;
       for(let i=0;i<SIDE;i++)if(row&(1<<i))terrainCells.push({x:x0+i,y:y0+j});
      }
      shade??=makeGroundShading(s,c,Math.round(c.snowCover*10)/10);
      entry={env:environment,fog,data,model:buildGround(s,shade,terrainCells)};
     }
     entry.rev=s.mapRevision;
    }
    cache.delete(id);cache.set(id,entry);
    active.set(id,entry.model);
   }
  // Keep a short two-chunk return buffer, then forget off-screen meshes.
  // Neither this cache nor GPU buffer eviction can touch the realm itself.
  const margin=2*SIDE;
  for(const id of cache.keys())if(!active.has(id)){
   const [cx,cy]=id.split(',').map(Number),u=cx*SIDE,v=cy*SIDE;
   if(u+SIDE<x-r-margin||v+SIDE<y-r-margin||u>x+r+margin||v>y+r+margin)cache.delete(id);
  }
  // One full visible set always fits; recent off-screen patches occupy
  // only the remainder and are evicted least-recently-used.
  const bound=Math.max(limit,active.size);
  while(cache.size>bound)cache.delete(cache.keys().next().value);
  active.resident=new Set(cache.keys());
  return active;
 };
}
const reliefClaimMemo=new WeakMap();
function visibleClaimBoundaries(s,region,heraldry,tactical=false){
 const scope=[heraldry.stamp,region.x,region.y,region.r,s.atlas?.length].join('/');
 const found=reliefClaimMemo.get(s),now=performance.now();
 // Excavation, rain and other map edits also bump mapRevision. Recheck
 // busy tactical regions at most a few times per second; keep the per-frame
 // fog and explored checks below, including when stepping into new ground.
 if(found?.scope===scope&&(found.revision===s.mapRevision||tactical&&now-found.at<330))return found.edges;
 // Terrain erosion, footpaths and construction progress frequently advance
 // mapRevision without modifying ownership. For bounded, non-annex worlds
 // retain exact edges when the compact claims and every banner are identical.
 // Do not hash individual hexes, and fall back on large/annexed worlds.
 let ownership=null;
 if(!s.atlas?.length){
  const hex=s.hexClaims??{},legacy=s.claims??{},keys=Object.keys(hex),oldKeys=Object.keys(legacy);
  if(keys.length<=4096&&oldKeys.length<=4096){
   const owners=new Set(Object.values(legacy));
   let runs=0;
   for(const key of keys){const row=hex[key];runs+=row.length;if(runs>16000)break;for(const r of row)owners.add(r[2]);}
   if(runs<=16000)ownership=JSON.stringify([hex,legacy,[...owners].map(id=>{const b=heraldry.banner(id);return [id,b?.id,b?.color];})]);
  }
 }
 if(ownership!==null&&found?.scope===scope&&found.ownership===ownership){
  found.revision=s.mapRevision;found.at=now;return found.edges;
 }
 const edges=[];
 for(const t of territoryCells(s,region.x-region.r,region.y-region.r,region.x+region.r,region.y+region.r)){
  const style=heraldry.banner(t.owner);if(!style)continue;
  const rim=hexCorners(t.q,t.r,TERRAIN_HEX_RADIUS).map(({x,y})=>({x:x+t.dx,y:y+t.dy}));
  for(let i=0;i<6;i++){
   const a=rim[i],b=rim[(i+1)%6],x=(a.x+b.x)*.5,y=(a.y+b.y)*.5;
   const other=territoryAt(s,x+(x-t.x)*.09,y+(y-t.y)*.09);
   if(other===t.owner||other&&heraldry.banner(other)?.id===style.id)continue;
   edges.push({a,b,x,y,t,color:style.color+'bf'});
  }
 }
 reliefClaimMemo.set(s,{scope,revision:s.mapRevision,at:now,ownership,edges});return edges;
}
// Draw only controlled, charted boundaries, not a grid or full-world mesh.
export function drawReliefClaimEdges(ctx,s,p,cam,region,heraldry,loaded=()=>true){
 if(cam.fp||cam.scale>27)return;
 const left=Math.floor((region.x-region.r)/SIDE),right=Math.floor((region.x+region.r)/SIDE);
 const top=Math.floor((region.y-region.r)/SIDE),bottom=Math.floor((region.y+region.r)/SIDE);
 const tactical=!!cam.commandTopDown;
 const project=(x,y)=>reliefProject(cam,x,y,tactical?0:reliefHeight(s,x,y)+.046);
 ctx.save();ctx.lineWidth=1.25;
 for(let cy=top;cy<=bottom;cy++)for(let cx=left;cx<=right;cx++){
  const key=cellKey(cx,cy),owner=s.claims[key],style=owner&&p.vision[key]&&heraldry.banner(owner);
  if(!style)continue;
  const x=cx*SIDE,y=cy*SIDE;
  ctx.strokeStyle=style.color+'b2';
  for(const [dx,dy,px,py,ix,iy] of [[-1,0,x,y,0,1],[1,0,x+SIDE,y,0,1],[0,-1,x,y,1,0],[0,1,x,y+SIDE,1,0]]){
   const other=s.claims[cellKey(cx+dx,cy+dy)];
   if(other===owner||other&&heraldry.banner(other)?.id===style.id)continue;
   ctx.beginPath();let count=0;
   for(let i=0;i<SIDE;i+=2){
    const a=px+ix*i,b=py+iy*i,u=a+2*ix,v=b+2*iy,mx=(a+u)*.5-dx*.45,my=(b+v)*.5-dy*.45;
    if(!explored(p,mx,my)||!fogShown(cam.mist,mx,my,1)||!loaded(Math.floor(mx),Math.floor(my)))continue;
    const start=project(a,b),end=project(u,v);
    ctx.moveTo(start.x,start.y);ctx.lineTo(end.x,end.y);count++;
   }
   if(count)ctx.stroke();
  }
 }
 // Modern claims trace actual hex edges, not the legacy whole-chunk mask.
 const byColor=new Map();
 for(const {a,b,x,y,t,color} of visibleClaimBoundaries(s,region,heraldry,tactical)){
  if(!explored(p,t.x,t.y)||!explored(p,x,y)||!fogShown(cam.mist,t.x,t.y,1)||!loaded(Math.floor(t.x),Math.floor(t.y)))continue;
  const start=project(a.x,a.y),end=project(b.x,b.y);
  if(start.behind||end.behind)continue;
  if(!byColor.has(color))byColor.set(color,[]);
  byColor.get(color).push([start,end]);
 }
 for(const [ink,segments] of byColor){
  ctx.strokeStyle=ink;ctx.beginPath();
  for(const [start,end] of segments){ctx.moveTo(start.x,start.y);ctx.lineTo(end.x,end.y);}
  ctx.stroke();
 }
 ctx.restore();
}
// Read chart bits before doing any height, material, river, road, or flora
// work. An empty bit never creates a mesh or a water packet. Ground keeps
// the original chunk bounds; detail keeps its original clip and mist.
function reliefPlan(s,p,region,cam,edits,environment,style){
 const {x,y,r}=region,left=x-r,top=y-r,right=x+r,bottom=y+r,plan=[];
 const maskLimit=(1<<RELIEF_BATCH)-1;
 const pop=[0,1,1,2,1,2,2,3,1,2,2,3,2,3,3,4];
 for(let cy=Math.floor(top/SIDE);cy<=Math.floor(bottom/SIDE);cy++)
  for(let cx=Math.floor(left/SIDE);cx<=Math.floor(right/SIDE);cx++){
   const rows=p.vision[cellKey(cx,cy)];
   if(!rows?.some(Boolean))continue;
   for(let row=0;row<SIDE;row+=RELIEF_BATCH)for(let col=0;col<SIDE;col+=RELIEF_BATCH){
    const u=cx*SIDE+col,v=cy*SIDE+row;
    const full=u>=left&&v>=top&&u+RELIEF_BATCH-1<=right&&v+RELIEF_BATCH-1<=bottom;
    const clear=(pad)=>{
     if(!full)return false;
     const f=cam.mist;
     if(!f)return true;
     const dx=Math.max(Math.abs(u+.5-f.sx),Math.abs(u+RELIEF_BATCH-.5-f.sx));
     const dy=Math.max(Math.abs(v+.5-f.sy),Math.abs(v+RELIEF_BATCH-.5-f.sy));
     return dx*dx+dy*dy<=(f.outer+pad)**2;
    };
    const allLand=clear(6),allWet=allLand||clear(11);
    let ground=0,land=0,count=0,wet=0;
    for(let j=0;j<RELIEF_BATCH;j++){
     let bits=(rows[row+j]??0)>>>col&maskLimit;
     const vbits=bits<<(j*RELIEF_BATCH);
     ground|=vbits;count+=pop[bits];
     if(allLand&&allWet){land|=vbits;wet|=vbits;continue;}
     while(bits){
      const i=31-Math.clz32(bits&-bits),X=u+i,Y=v+j,bit=1<<(j*RELIEF_BATCH+i);
      bits&=bits-1;
      if(X<left||X>right||Y<top||Y>bottom)continue;
      if(fogShown(cam.mist,X+.5,Y+.5,6,true))land|=bit;
      if(fogShown(cam.mist,X+.5,Y+.5,11,true))wet|=bit;
     }
    }
    if(!ground)continue;
    const id=cellKey(Math.floor(u/RELIEF_BATCH),Math.floor(v/RELIEF_BATCH));
    const cover=ground+'/'+land+'/'+wet,local=edits.get(id),groundEdit=local?.ground??edits.fallback??0,sceneryEdit=local?.scenery??edits.fallback??0;
    // A road or bridge can acquire a missing half-span when the chart
    // opens its adjoining tile, even if this batch was already complete.
    // Read the 1-tile sight halo via chart masks, not world generation.
    let sightHalo=0,part=0;
    if(ground)for(let j=-1;j<=RELIEF_BATCH;j++){
     const y=v+j,by=Math.floor(y/SIDE),r=y-by*SIDE;
     const own=by===cy?rows:p.vision[cellKey(cx,by)];
     let bits;
     if(col===0)bits=((own?.[r]??0)<<1)|((p.vision[cellKey(cx-1,by)]?.[r]??0)>>(SIDE-1)&1);
     else if(col===SIDE-RELIEF_BATCH)
      bits=((own?.[r]??0)>>(col-1))|((p.vision[cellKey(cx+1,by)]?.[r]??0)&1)<<(RELIEF_BATCH+1);
     else bits=(own?.[r]??0)>>(col-1);
     sightHalo+=(bits&((1<<(RELIEF_BATCH+2))-1))*64**part++;
    }
    const groundStamp=[environment,ground,groundEdit,sightHalo,groundSoilStamp(s,u,v,u+RELIEF_BATCH,v+RELIEF_BATCH)].join('/');
    const stamp=[groundStamp,sceneryEdit,cover,style(u,v,land)].join('/');
    const covers=(x,y)=>!!(wet&(1<<((y-v)*RELIEF_BATCH+x-u)));
    plan.push({id,x:u,y:v,cover,stamp,groundStamp,ground,land,wet,covers,count,sightHalo,fullChart:sightHalo===64**6-1,group:cellKey(cx,cy)});
   }
  }
 return plan;
}
// The region or art anchor can move without changing an entire band of
// scenery. A footprint crossing the band edge is rechecked locally.
function reliefBand(x,y,ax,ay,r){
 const d=Math.hypot(x+RELIEF_BATCH*.5-ax,y+RELIEF_BATCH*.5-ay),pad=3.6;
 return d+pad<=r?'in':d-pad>r?'out':ax+','+ay;
}
function reliefCells(x,y,bits){
 const list=[];
 while(bits){
  const i=31-Math.clz32(bits&-bits);
  list.push({x:x+i%RELIEF_BATCH,y:y+Math.floor(i/RELIEF_BATCH)});bits&=bits-1;
 }
 return list;
}
function buildGround(s,shade,terrainCells){
 const model=new RealmMesh(),{vertices,faces}=stitchedRelief(s,terrainCells);
 const colors=vertices.map(([x,y])=>shade(x,y));
 model.layer=0;
 for(const {a,b,c} of faces)model.groundTri(vertices[a],vertices[b],vertices[c],colors[a],colors[b],colors[c]);
 model.values=new Float32Array(model.values);
 return model;
}
// Keep the canonical height samples under the hex mesh so old terrain,
// houses, bridges and water still meet exactly across the cache transition.
export function buildHexGround(s,shade,cells,detail,p,coarse=false){
 const chunks=new Map(),volume=volumetricTerrainActive(s),skip=new Set();
 // Distant smooth ground may use a thin error-bounded fan on low-power
 // renderers. Full spatial detail and every altered/cave patch stay MC.
 if(volume&&coarse){
  const keys=new Set(cells.map(({x,y})=>cellKey(x,y))),vertical=reliefVertical(s),field=volumetricField(s);
  for(const {x,y} of cells){if(x%2||y%2)continue;
   if(![[0,0],[1,0],[0,1],[1,1]].every(([a,b])=>keys.has(cellKey(x+a,y+b))&&chartedHexesInSquare(p,x+a,y+b)===null))continue;
   const patch=volumetricSmoothPatch(s,x,y);if(!patch)continue;
   const key='volume:'+cellKey(Math.floor(x/4),Math.floor(y/4));let mesh=chunks.get(key);if(!mesh){mesh=new RealmMesh();mesh.layer=0;chunks.set(key,mesh);}
   const vert=([u,v,z])=>{const dx=field.height(u-.25,v)-field.height(u+.25,v),dy=field.height(u,v-.25)-field.height(u,v+.25),nz=.5/Math.hypot(dx,dy,.5);return {p:[u,v,z*vertical],ink:shade(u,v).map(a=>a*(.86+.14*nz))};};
   const ring=patch.ring.map(vert),mid=vert(patch.center);
   for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];mesh.groundTri(a.p,b.p,mid.p,a.ink,b.ink,mid.ink);}
   for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]])skip.add(cellKey(x+a,y+b));
  }
 }
 for(const {x,y} of cells){
  if(skip.has(cellKey(x,y)))continue;
  const chart=chartedHexesInSquare(p,x,y);
  if(chart?.length===0)continue;
  if(volumetricTerrainActive(s)){
   const facets=fineTerrainFacets(s,x,y,shade);
   const key='volume:'+cellKey(Math.floor(x/4),Math.floor(y/4));
   let mesh=chunks.get(key);if(!mesh){mesh=new RealmMesh();mesh.layer=0;chunks.set(key,mesh);}
   // Fog is a gameplay mask, not geometry. Entire uncharted squares
   // were already skipped; partly charted tiles clip only visible XY.
   for(const tri of facets){
    if(chart&&tri.some(a=>!chartedWorld(p,a.x,a.y)))continue;
    const [a,b,c]=tri;mesh.groundTri([a.x,a.y,a.z],[b.x,b.y,b.z],[c.x,c.y,c.z],a.ink,b.ink,c.ink);
   }
   continue;
  }
  const fine=fineTerrainActive(s,x+.5,y+.5);
  const precise=fine&&!coarse;
  const corners=precise?null:(fine?[[x,y],[x+1,y],[x+1,y+1],[x,y+1],[x+.5,y+.5]]
   .map(([u,v])=>[u,v,reliefHeight(s,u,v)]):reliefDiamond(s,x,y)).map(([u,v,z])=>({x:u,y:v,z,ink:shade(u,v)}));
  let facets=precise?fineTerrainFacets(s,x,y,shade):[0,1,2,3].map(i=>[corners[i],corners[(i+1)%4],corners[4]]);
  if(!fine&&s.fineEarth&&[...hexesOverRect(x-.55,y-.55,x+1.55,y+1.55,TERRAIN_HEX_RADIUS)].some(({q,r})=>workedRoadHex(s,q,r))){
   // Old realms retain their original flat triangles and heights. Cut
   // their paint at road-size resolution instead of resampling geometry.
   facets=[...hexesOverRect(x,y,x+1,y+1,TERRAIN_HEX_RADIUS)].flatMap(({q,r})=>{
    const boundary=hexCorners(q,r,TERRAIN_HEX_RADIUS);
    return facets.flatMap(tri=>{
     const clipped=cutReliefPolygon(tri,boundary);
     return clipped.length?[clipped.map(p=>({...p,ink:shade(p.x,p.y)}))]:[];
    });
   });
  }
  const visibleFacets=chart?facets.flatMap(facet=>chart.map(h=>cutReliefPolygon(facet,h.corners)).filter(v=>v.length>=3)):facets;
  splitReliefHexes(x,y,visibleFacets,!chart&&detail&&!fine,(key,a,b,c)=>{
   let mesh=chunks.get(key);
   if(!mesh){mesh=new RealmMesh();mesh.layer=0;chunks.set(key,mesh);}
   mesh.groundTri([a.x,a.y,a.z],[b.x,b.y,b.z],[c.x,c.y,c.z],a.ink,b.ink,c.ink);
  });
  if(fine&&s.fineEarth){
   const faces=excavationFaces(s,x,y,shade);
   if(faces.length){
    const key=excavationChunkKey(...streamingHex(x+.5,y+.5));
    let mesh=chunks.get(key);
    if(!mesh){mesh=new RealmMesh();mesh.layer=0;chunks.set(key,mesh);}
    for(const [a,b,c,ink] of faces)if(!chart||[a,b,c].every(v=>chartedWorld(p,v[0],v[1])))mesh.groundTri(a,b,c,ink,ink,ink);
   }
  }
 }
 for(const mesh of chunks.values())mesh.values=new Float32Array(mesh.values);
 return chunks;
}
// Terrain is streamed in small hexagonal buffers. Keep separate scenery
// buckets so a moving or changing prop does not repack a ground chunk.
function packRelief(models){
 const mesh=new RealmMesh();
 mesh.values=new Float32Array(models.reduce((n,m)=>n+m.values.length,0));
 let start=0;
 for(const m of models){
  mesh.values.set(m.values,start);start+=m.values.length;
  for(let i=0;i<m.layers.length;i++){mesh.layers.push(m.layers[i]);mesh.opacity.push(m.opacity[i]??1);}
 }
 return mesh;
}
// A removed interval is an exact authored mesh span. Unrelated
// geometry in this scenery batch keeps its original colors and depth.
export function appendReliefRange(target,source,start=0,end=source.values.length,alpha=1,dither=false){
 const first=target.opacity.length;
 if(target.copyVertexRange)target.copyVertexRange(source,start,end);
 for(let i=start;i<end;i+=18){
  if(!target.copyVertexRange)for(let j=i;j<i+18;j++)target.values.push(source.values[j]);
  target.layers.push(source.layers[i/18]);target.opacity.push((source.opacity[i/18]??1)*alpha);
 }
 if(dither)markCameraDither(target,first);
 return target;
}
function markCameraDither(mesh,first){
 const select=mesh.objectDither??=new Set();
 for(let i=first;i<mesh.opacity.length;i++)select.add(i);
}
function uncoveredScenery(mesh,omitted){
 if(!omitted?.length)return mesh;
 const out=new RealmMesh();let start=0;
 for(const part of omitted){
  appendReliefRange(out,mesh,start,part.start);start=part.end;
 }
 return appendReliefRange(out,mesh,start);
}
const reliefIdentity=new WeakMap();let nextReliefIdentity=0;
function reliefToken(o){let n=reliefIdentity.get(o);if(n===undefined){n=++nextReliefIdentity;reliefIdentity.set(o,n);}return n;}
function reliefMembersMatch(current,row,key){
 const cached=row?.[key]??row?.keys?.[key];
 if(!cached||current.length!==cached.length)return false;
 if(!row[key])return current.every((o,i)=>reliefToken(o)===cached[i]);
 return current.every((o,i)=>o===cached[i]);
}
function reliefModelBytes(m){return (m.values.byteLength??m.values.length*8)+m.layers.length*16+128;}
function groupRelief(active,old,outer,masked,overview=null,retention=0){
 const groups=new Map(),land=new Map(),patches=new Map();
 for(const q of active.values()){
  const id='scenery:'+q.group;
  if(!groups.has(id))groups.set(id,[]);
  groups.get(id).push(q);
  for(const [hex,mesh] of q.mesh){
   const key='hex:'+hex;
   if(!land.has(key))land.set(key,[]);
   land.get(key).push(mesh);
  }
 }
 if(overview)for(const [id,models] of overview)land.set('hex:overview:'+id,models);
 for(const [id,models] of land){
  const previous=old.get(id);
  if(!reliefMembersMatch(models,previous,'members'))
   old.set(id,{members:models,model:models.length===1?models[0]:packRelief(models)});
  else if(previous.keys){previous.members=models;delete previous.keys;}
  patches.set(id,old.get(id).model);
 }
 for(const [id,members] of groups){
  // Stable member order means unchanged buffers survive a zoom or pan.
  members.sort((a,b)=>a.y-b.y||a.x-b.x);
  const detail=members.flatMap(q=>(q.scenery.outer??[]).map(o=>outer.has(o.key)?o.rich:o.plain));
  const excluded=[...members.flatMap(q=>masked.get(q.scenery.model)??[]),...detail.flatMap(m=>masked.get(m)??[])];
  const last=old.get(id);
  if(!reliefMembersMatch(members,last,'members')||!reliefMembersMatch(detail,last,'detail')||!reliefMembersMatch(excluded,last,'excluded')){
   const model=packRelief([...members.map(q=>uncoveredScenery(q.scenery.model,masked.get(q.scenery.model))),...detail.map(m=>uncoveredScenery(m,masked.get(m)))]);
   old.set(id,{members,detail,excluded,model});
  }else if(last.keys){Object.assign(last,{members,detail,excluded});delete last.keys;}
  patches.set(id,old.get(id).model);
 }
 if(retention){
  let bytes=0,size=0;
  for(const [id,row] of old)if(!patches.has(id)){
   if(!row.keys){
    row.keys={};for(const k of ['members','detail','excluded'])if(row[k]){row.keys[k]=row[k].map(reliefToken);delete row[k];}
   }
   bytes+=reliefModelBytes(row.model);size++;
  }
  for(const [id,row] of old)if(!patches.has(id)&&(bytes>retention||size>520)){
   bytes-=reliefModelBytes(row.model);size--;old.delete(id);
  }
  // Refresh usage only when the stream changes. Inactive batches are not drawn.
  for(const id of patches.keys()){const row=old.get(id);old.delete(id);old.set(id,row);}
 }else for(const id of old.keys())if(!patches.has(id))old.delete(id);
 patches.resident=new Set(patches.keys());
 return patches;
}
// A distant scenic pass can travel faster than the detailed chunk queue.
 // Keep an inexpensive, real-height ground preview under the streamed
 // scene. Detailed meshes replace it batch for batch, not by clearing the view.
const scenicGroundCaches=new WeakMap();
function prepareScenicGround(s,c){
 const key=[c.index,c.blendTo,Math.round(c.blend*8),Math.round(c.snowCover*8),s.geology?.revision??0].join('/');
 let cache=scenicGroundCaches.get(s);
 if(cache?.key!==key){cache={key,byBatch:new Map(),shade:makeGroundShading(s,c,Math.round(c.snowCover*10)/10)};scenicGroundCaches.set(s,cache);}
 return cache;
}
function scenicGround(s,cache,x,y){
 const id=cellKey(x/RELIEF_BATCH,y/RELIEF_BATCH);
 let mesh=cache.byBatch.get(id);
 if(mesh)return mesh;
 const b=RELIEF_BATCH,m=b*.5,xy=[[x,y],[x+b,y],[x+b,y+b],[x,y+b],[x+m,y+m]];
 const vertices=xy.map(([u,v])=>[u,v,reliefHeight(s,u,v)]),inks=xy.map(([u,v])=>cache.shade(u,v));
 mesh=new RealmMesh();mesh.layer=0;
 for(let i=0;i<4;i++)mesh.groundTri(vertices[i],vertices[(i+1)%4],vertices[4],inks[i],inks[(i+1)%4],inks[4]);
 mesh.values=new Float32Array(mesh.values);
 if(cache.byBatch.size>=3500)cache.byBatch.delete(cache.byBatch.keys().next().value);
 cache.byBatch.set(id,mesh);return mesh;
}
export function prewarmScenicGround(s,x,y){
 const cache=prepareScenicGround(s,realmClimate(s));
 for(let j=0;j<8;j+=RELIEF_BATCH)for(let i=0;i<8;i+=RELIEF_BATCH)scenicGround(s,cache,x+i,y+j);
}
function coverScenicTerrain(s,c,frame,region,patches){
 const cache=prepareScenicGround(s,c),{x,y,r}=region,b=RELIEF_BATCH;
 let preview=0;
 for(let j=Math.floor((y-r)/b);j<=Math.floor((y+r)/b);j++)for(let i=Math.floor((x-r)/b);i<=Math.floor((x+r)/b);i++){
  const id=cellKey(i,j);if(frame.active.has(id))continue;
  patches.set('scenic:'+id,scenicGround(s,cache,i*b,j*b));preview++;
 }
 patches.resident=new Set(patches.keys());
 return preview;
}
// Build a cheap, height-bearing first pass on the same charted patches as
// exact ground. Full interiors take just one fan; the frontier is clipped
// to the exact exploration hexes before upload, including across chunk edges.
const overviewInk={grass:'#787e50',forest:'#526941',hill:'#8b816a',peak:'#a69e91',sand:'#b4a484',river:'#3c6777',lake:'#3c6777',ocean:'#305766',marsh:'#575f45',snow:'#d9e1df'};
export function buildReliefOverview(s,p,q,mask,snow=0,samples=null){
 const mesh=new RealmMesh();mesh.layer=0;
 const inkFor=(x,y)=>{
  const kind=terrain(s,x,y),base=rgb(overviewInk[kind]??overviewInk.grass);
  const wet=kind==='ocean'||kind==='river'||kind==='lake';
  return wet||snow<=0?base:base.map((n,i)=>n+(rgb(overviewInk.snow)[i]-n)*snow*.46);
 };
 const pos=v=>[v.x,v.y,v.z];
 const emit=poly=>{
  for(let i=1;i+1<poly.length;i++){
   const a=poly[0],b=poly[i],c=poly[i+1];
   if(Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))>1e-10)mesh.groundTri(pos(a),pos(b),pos(c),a.ink,b.ink,c.ink);
  }
 };
 if(!mask)return mesh;
 const b=RELIEF_BATCH,x=q.x,y=q.y;
 // Five samples per patch even at the fog frontier. The exact footprint
 // is cut in XY without resampling heights at every tiny clipped vertex.
 const pads=[[x,y],[x+b,y],[x+b,y+b],[x,y+b],[x+b*.5,y+b*.5]];
 // Use one shared 8-unit height lattice for the temporary overview.
 // Exact meshes still reproduce every fine column and edited surface.
 // Interpolating actual corner heights costs far less than regenerating
 // five fine hex surfaces for every arriving 4x4 patch.
 const measure=(u,v)=>{
  if(!samples)return reliefHeight(s,u,v);
  const id=cellKey(u,v);let h=samples.get(id);
  if(h===undefined){h=reliefHeight(s,u,v);samples.set(id,h);}
  return h;
 };
 if(volumetricTerrainActive(s)){
  // The near MC mesh and temporary overview must share the exact same
  // edge samples. The old 8-unit preview lattice left black gaps at
  // steep elevation changes between streamed batches. Keep quarter-unit
  // seam vertices and a coarser interior fan; no discontinuous skirts.
  const rim=(u,v,size)=>{
   const ring=[],steps= Math.round(size*4);
   for(let i=0;i<steps;i++){const t=i*.25;ring.push([u+t,v]);}
   for(let i=0;i<steps;i++){const t=i*.25;ring.push([u+size,v+t]);}
   for(let i=0;i<steps;i++){const t=i*.25;ring.push([u+size-t,v+size]);}
   for(let i=0;i<steps;i++){const t=i*.25;ring.push([u,v+size-t]);}
   return ring;
  };
  const pieces=[];
  const patch=(u,v,size,chart=null)=>{
   const ink=inkFor(Math.floor(u+size*.5),Math.floor(v+size*.5));
   const lift=([x,y])=>({x,y,z:measure(x,y),ink});
   const boundary=rim(u,v,size).map(lift),mid=lift([u+size*.5,v+size*.5]);
   if(!chart)pieces.push({u,v,size,boundary,mid});
   for(let i=0;i<boundary.length;i++){
    const tri=[boundary[i],boundary[(i+1)%boundary.length],mid];
    if(!chart)emit(tri);else for(const h of chart){const poly=cutReliefPolygon(tri,h.corners);if(poly.length>=3)emit(poly);}
   }
  };
  // Two-unit interior fans keep the cold preview cheap but still
  // use quarter-unit edge samples. Fog partials use one-unit fans.
  if(q.fullChart&&mask===((1<<(b*b))-1)){
   for(let j=0;j<b;j+=2)for(let i=0;i<b;i+=2)patch(x+i,y+j,2);
  }else for(const {x:u,y:v} of reliefCells(x,y,mask)){
   const chart=chartedHexesInSquare(p,u,v);if(chart?.length===0)continue;patch(u,v,1,chart);
  }
  mesh.resourceBase={volume:true,pieces};mesh.values=new Float32Array(mesh.values);return mesh;
 }
 const z=pads.map(([u,v])=>{
  if(!samples)return measure(u,v);
  const x=Math.floor(u/8)*8,y=Math.floor(v/8)*8,dx=(u-x)/8,dy=(v-y)/8;
  const a=measure(x,y);
  if(!dx&&!dy)return a;
  if(!dy)return a+(measure(x+8,y)-a)*dx;
  if(!dx)return a+(measure(x,y+8)-a)*dy;
  const b=measure(x+8,y),c=measure(x,y+8),d=measure(x+8,y+8);
  return (a+(b-a)*dx)*(1-dy)+(c+(d-c)*dx)*dy;
 });
 if(q.fullChart&&mask===((1<<(b*b))-1)){
  mesh.resourceBase=z;
  const ink=inkFor(...pads[4]),points=pads.map(([x,y],i)=>({x,y,z:z[i],ink}));
  for(let i=0;i<4;i++)emit([points[i],points[(i+1)%4],points[4]]);
 }else{
  const bump=z[4]-(z[0]+z[1]+z[2]+z[3])*.25;
  let ink=null;
  const lift=(u,v)=>{
   const j=(u-x)/b,k=(v-y)/b;
   const h=(z[0]*(1-j)+z[1]*j)*(1-k)+(z[3]*(1-j)+z[2]*j)*k+bump*(1-Math.abs(j*2-1))*(1-Math.abs(k*2-1));
   return {x:u,y:v,z:h,ink};
  };
  for(const {x:u,y:v} of reliefCells(x,y,mask)){
   const chart=chartedHexesInSquare(p,u,v);
   if(chart?.length===0)continue;
   if(!ink){const where=chart?.[0]??{x:u+.5,y:v+.5};ink=inkFor(where.x,where.y);}
   const cell=[{x:u,y:v},{x:u+1,y:v},{x:u+1,y:v+1},{x:u,y:v+1}];
   if(!chart)emit(cell.map(o=>lift(o.x,o.y)));
   else for(const {corners} of chart){
    // The polygon clip interpolates actual attributes, so clip the flat,
    // cheaply lifted boundary and then apply the common height field.
    const flat=corners.map(o=>({x:o.x,y:o.y,z:0,ink}));
    emit(cutReliefPolygon(flat,cell).map(o=>lift(o.x,o.y)));
   }
  }
 }
 mesh.values=new Float32Array(mesh.values);
 return mesh;
}
// One stable buffer per world group, plus a bounded cache of the small
// pieces. Nearest on-screen patches get the frame budget before the margin.

// Match the 4 triangle overview fan exactly, not its bilinear fallback.
export function overviewResourceBase(q,z,x,y,natural){
 if(z.volume){
  const p=z.pieces.find(p=>x>=p.u&&x<p.u+p.size&&y>=p.v&&y<p.v+p.size);if(!p)return null;
  const {mid,boundary}=p;
  for(let i=0;i<boundary.length;i++){
   const a=boundary[i],b=boundary[(i+1)%boundary.length],ax=a.x-mid.x,ay=a.y-mid.y,bx=b.x-mid.x,by=b.y-mid.y,dx=x-mid.x,dy=y-mid.y,d=ax*by-ay*bx;
   if(Math.abs(d)<1e-10)continue;
   const u=(dx*by-dy*bx)/d,v=(ax*dy-ay*dx)/d;
   if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7){const h=mid.z+(a.z-mid.z)*u+(b.z-mid.z)*v;return Math.abs(natural-h)<=.16?h:null;}
  }return null;
 }
 const u=(x-q.x)/RELIEF_BATCH,v=(y-q.y)/RELIEF_BATCH;
 if(u<0||u>=1||v<0||v>=1)return null;
 let h;
 if(v<=u&&v<=1-u)h=(1-u-v)*z[0]+(u-v)*z[1]+2*v*z[4];
 else if(u>=v&&u>=1-v)h=(u-v)*z[1]+(u+v-1)*z[2]+2*(1-u)*z[4];
 else if(v>=u&&v>=1-u)h=(u+v-1)*z[2]+(v-u)*z[3]+2*(1-v)*z[4];
 else h=(v-u)*z[3]+(1-v-u)*z[0]+2*u*z[4];
 return Math.abs(natural-h)<=.16?h:null;
}
export function earlyReliefScenery(s,p,cam,c,region,q,overview){
 const z=overview?.resourceBase;if(!z)return null;
 const model=new RealmMesh(),contacts=new Map(),native=[],falls=[];
 for(const {x,y} of reliefCells(q.x,q.y,q.land)){
  const ground=terrain(s,x,y);if(waterTile(ground))continue;
  appendLandResources(s,p,cam,c,region,x,y,ground,roadTier(s,x,y),model,native,falls,contacts,
   (u,v,h)=>overviewResourceBase(q,z,u,v,h));
 }
 model.values=new Float32Array(model.values);
 return {model,contacts};
}
export function createReliefOverview(){
 const cache=new Map(),displayed=new Map();
 let world=null,hero=null,plan=null,focus=null,ordered=[],cursor=0,approved=new Map(),groups=new Map(),detail=0;
 const early=new Map(),earlyMemo=new Map();
 let watchFog,lastTime,sampleRevision=null,heightSamples=new Map();
 const priority=(q,cam)=>{
  const x=q.x+RELIEF_BATCH*.5,y=q.y+RELIEF_BATCH*.5,dx=x-cam.x,dy=y-cam.y,gap=dx*dx+dy*dy;
  if(cam.fp){
   const a=cam.fp.yaw,forward=dx*Math.cos(a)+dy*Math.sin(a);
   const lateral=Math.abs(dy*Math.cos(a)-dx*Math.sin(a));
   return {visible:gap<49||forward>=-3&&lateral<Math.max(0,forward)*1.9+5,rank:gap};
  }
  const v=reliefProject(cam,x,y,cam.h3??0),pad=cam.scale;
  return {visible:v.x>=-3*pad&&v.x<=cam.w+3*pad&&v.y>=-8*pad&&v.y<=cam.h+12*pad,rank:gap};
 };
 return (s,p,frame,cam,c,low,resourcePass=null)=>{
  const fog=p.fogRevision??0;
  if(world!==s||hero!==p||watchFog>fog||lastTime>s.time+1e-6){
   heightSamples.clear();sampleRevision=null;cache.clear();displayed.clear();early.clear();earlyMemo.clear();groups=new Map();plan=focus=null;world=s;hero=p;
  }
  watchFog=fog;lastTime=s.time;
  // Stay on the same ranked queue when the camera moves within a tile.
  const mark=[Math.floor(cam.x/2),Math.floor(cam.y/2),cam.w,cam.h,Math.round(cam.scale),cam.fp?Math.round(cam.fp.yaw*3):'ortho'].join('/');
  const refresh=plan!==frame.planned||focus!==mark;
  if(refresh){
   plan=frame.planned;focus=mark;cursor=0;
   ordered=plan.map(q=>({q,...priority(q,cam)})).filter(o=>o.visible)
    .sort((a,b)=>a.rank-b.rank||a.q.y-b.q.y||a.q.x-b.q.x).map(o=>o.q);
   approved=new Map(ordered.map(q=>[q.id,q]));
  }
  let changed=false,work=0,used=0,propsChanged=false;
  const need=q=>q.ground&~(frame.active.get(q.id)?.ground??0);
  const signature=(q,mask)=>q.groundStamp+'/'+mask;
  if(refresh||frame.changed)for(const [id,row] of displayed){
   const q=approved.get(id);
   if(!q||signature(q,need(q))!==row.signature){displayed.delete(id);changed=true;}
  }
  // Apply cached previews anywhere in view before allocating cold jobs.
 // This avoids a strip of blank terrain behind a single cold center patch.
 const started=performance.now(),limit=low?96:192,deadline=low?3.2:5.2;
 const stamp=[s.seed,s.mapRevision,s.geology?.revision,s.geology?.drift,s.atlas?.length].join('/');
 if(sampleRevision!==stamp||heightSamples.size>16000){sampleRevision=stamp;heightSamples.clear();}
 const samples=heightSamples;
 if(refresh||frame.changed){
  let inspected=0;
  for(const q of ordered){
   if(++inspected>1024||inspected>64&&performance.now()-started>1.5)break;
   const mask=need(q);if(!mask||displayed.has(q.id))continue;
   const key=q.id+'@'+mask,entry=cache.get(key);
   if(entry?.signature!==signature(q,mask))continue;
   displayed.set(q.id,entry);cache.delete(key);cache.set(key,entry);used++;changed=true;
  }
 }
  while(cursor<ordered.length){
   const q=ordered[cursor],mask=need(q);
   if(!mask||displayed.has(q.id)){cursor++;continue;}
   const stamp=signature(q,mask),key=q.id+'@'+mask;
   let entry=cache.get(key);
   if(entry?.signature!==stamp){
    if(work>=limit||work>0&&performance.now()-started>=deadline)break;
    const mesh=buildReliefOverview(s,p,q,mask,Math.round(c.snowCover*10)/10,samples);
    entry={mesh,signature:stamp,group:q.group};
    cache.delete(key);cache.set(key,entry);work++;
    if(cache.size>1800)cache.delete(cache.keys().next().value);
   }else if(++used>150)break;
   displayed.set(q.id,entry);changed=true;cursor++;
  }

  const nearResource=(q)=>Math.hypot(q.x+RELIEF_BATCH*.5-cam.x,q.y+RELIEF_BATCH*.5-cam.y)<=12;
  for(const [id,entry] of early){
   const q=approved.get(id),o=displayed.get(id);
   if(!resourcePass||!q||!o||!nearResource(q)||entry.stamp!==q.stamp||entry.mesh!==o.mesh){
    early.delete(id);propsChanged=true;
   }
  }
  if(resourcePass&&displayed.size){
   const t0=performance.now();
   let attempts=0;
   for(const q of ordered){
    if(!nearResource(q))continue;
    const o=displayed.get(q.id);
    if(!o?.mesh.resourceBase||early.has(q.id)||q.land!==q.ground)continue;
    let e=earlyMemo.get(q.id);
    if(!e||e.stamp!==q.stamp||e.mesh!==o.mesh){
     if(attempts>=resourcePass.max||attempts&&performance.now()-t0>resourcePass.ms)break;
     e={stamp:q.stamp,mesh:o.mesh,scenery:resourcePass.build(q,o.mesh)};attempts++;
     if(earlyMemo.size>=96)earlyMemo.delete(earlyMemo.keys().next().value);
     earlyMemo.set(q.id,e);
    }
    early.set(q.id,e);propsChanged=true;
   }
  }
   // Regroup only when coverage changes; preserve deterministic upload order.
  if(changed){
   groups=new Map();
   for(const [id,row] of [...displayed].sort((a,b)=>a[0].localeCompare(b[0]))){
    if(!row.mesh.values.length)continue;
    let group=groups.get(row.group);if(!group)groups.set(row.group,group=[]);
    group.push(row.mesh);
   }
  }
  if(refresh||frame.changed)detail=ordered.reduce((n,q)=>n+Number(!need(q)),0);
  return {groups,changed,work,used,visible:ordered.length,pending:ordered.length-cursor,shown:displayed.size,detail,early,propsChanged};
 };
}
// Static geometry is the most expensive cold-streaming operation. The
// dedicated worker owns only disposable render snapshots. Authoritative
// simulation, picking and chart logic remain on the main thread.
function createMeshWorker(){
 let worker=null,world=null,hero=null,serial=0,busy=0,started=0,failed=false,lastSnapshot='',lastWorldTime=0,used=0;
 const ready=new Map();
 const stop=()=>{worker?.terminate();worker=null;busy=0;ready.clear();lastSnapshot='';serial++;};
 const key=(q,fine,coarse)=>q.id+'/'+q.groundStamp+'/'+Number(fine)+'/'+Number(coarse);
 function sync(s,p){
  if(world!==s||hero!==p||s.time+1e-6<lastWorldTime){stop();world=s;hero=p;failed=false;}
  lastWorldTime=s.time;
  if(worker&&busy&&performance.now()-started>15000){stop();failed=true;}
  if(!worker&&!failed&&typeof Worker==='function'){
   try{
    worker=new Worker(new URL('./terrain-mesh-worker.mjs',import.meta.url),{type:'module'});
    const active=worker;
    worker.onmessage=({data:d})=>{
     if(worker!==active||d.batch!==busy)return;
     if(d.error){stop();failed=true;return;}
     if(d.key&&d.mesh){ready.set(d.key,new Map(d.mesh));while(ready.size>24)ready.delete(ready.keys().next().value);}
     if(d.done)busy=0;
    };
    worker.onerror=()=>{if(worker===active){stop();failed=true;}};
   }catch{failed=true;}
  }
 }
 return {
  prefetch(s,p,c,pending,cache,fine,coarse){
   sync(s,p);if(!worker||busy)return;
   const jobs=[];
   for(const q of pending){
    const f=fine(q.x,q.y),l=coarse(q.x,q.y),old=cache.get(q.id),id=key(q,f,l);
    if(ready.has(id)||old?.groundStamp===q.groundStamp&&old.hexDetail===f&&old.leanTerrain===l)continue;
    jobs.push({key:id,cells:reliefCells(q.x,q.y,q.ground),detail:f,coarse:l});
    if(jobs.length>=6)break;
   }
   if(!jobs.length)return;
   // Every job in a batch samples one consistent world and chart. If
   // unrelated physics advances, a result may still be used only when the
   // exact current local geometry and chart stamp match the submitted job.
   const stamp=[s.mapRevision,s.volumetricTerrain?.revision,s.volumetricFeatureRevision,p.fogRevision,s.soilPaintVersion,s.geology?.revision,s.geology?.drift,s.seed,s.settlementGen,c.index,c.blendTo,Math.round(c.blend*12),Math.round(c.snowCover*10)].join('/');
   const replace=lastSnapshot!==stamp;
   busy=++serial;started=performance.now();
   try{
    worker.postMessage({batch:busy,s:replace?s:null,p:replace?{vision:p.vision}:null,c,jobs});
    lastSnapshot=stamp;
   }catch{stop();failed=true;}
  },
  take(q,fine,coarse,force){
   const id=key(q,fine,coarse),mesh=ready.get(id);
   if(mesh){ready.delete(id);used++;return {mesh};}
   return !worker||force?null:false;
  },
  get used(){return used;},get running(){return !!worker;}
 };
}
export function createRealm3d(canvas){
 let snowCache=null;
 const clearance=createCameraClearance(),meshWorker=createMeshWorker();
 let terrainCoverSample=null,resourceCover=new Map(),resourceProbe=null,sceneryOuter=new Set();
 const sightActors=createSightFades(),sightProps=createSightFades(),sightCarts=createSightFades(),sightFixtures=createSightFades();
 let surface=null,backend=null,version=null,terrainMist=null,waterCache=null,falls=[],direct=false;
 // Keep the existing map as the input and overlay canvas. The world
 // itself can be composited below it, rather than read through Canvas2D
 // every frame. Detached canvases remain available to tests/embedders.
 const canPresentDirectly=!!canvas.parentElement?.insertBefore&&canvas.id==='map';
 const showSurface=show=>{if(direct&&surface.hidden===show)surface.hidden=!show;};
 let constructionGhostModel=null,primer=null,groupScope=null,keptTerrain=0;
 const dynamicStores=[{gpuDirect:true},{gpuDirect:true}];let nextDynamicStore=0;
 let contactWorld=null,contactRoots=new Map(),contactThings=new Map(),contactBlockers=[],contactPassThrough=new Set();
 const footContacts=new Map(),bodyMotion=createBodyMotion();
 const trapModels=new Map(),cemeteryModels=new Map(),bodyCartModels=new Map(),outdoorFurnitureModels=new Map(),buildingModels=new Map(),siteModels=new Map(),linearModels=new Map(),wallModels=new Map(),schedule=createReliefSchedule(),terrainOverview=createReliefOverview(),groups=new Map(),blank=new RealmMesh();
 const ready=()=>{
  if(!backend){
   try{
    surface=canvas.ownerDocument.createElement('canvas');
    backend=makeGPU(surface,canPresentDirectly);
    if(backend){
     if(canPresentDirectly){
      surface.hidden=true;surface.setAttribute('aria-hidden','true');
      Object.assign(surface.style,{position:'absolute',left:'50%',top:'50%',transform:'translate(-50%,-50%)',pointerEvents:'none'});
      canvas.style.position='relative';
      canvas.parentElement.insertBefore(surface,canvas);direct=true;
     }
     surface.addEventListener('webglcontextlost',e=>{e.preventDefault();showSurface(false);backend=makeSoftware(canvas.ownerDocument);version=null;});
     surface.addEventListener('webglcontextrestored',()=>{try{backend=makeGPU(surface,direct)??makeSoftware(canvas.ownerDocument);}catch{backend=makeSoftware(canvas.ownerDocument);}version=null;});
    }
   }catch{}
   if(!backend)backend=makeSoftware(canvas.ownerDocument);
  }
  return true;
 };
 return {available:ready,renderInterval:()=>1000/72,hide:()=>showSurface(false),contactDepth(s,ray,target,max){
  if(!contactWorld||s.seed!==contactWorld.seed||s.settlementGen!==contactWorld.settlementGen)return null;
  const part=target.sel==='node'?contactRoots.get(target.id):contactThings.get(target.sel+':'+target.id);
  if(!part)return target.sel==='node'&&target.kind!=='spring'?Infinity:null;
  if(part.bounds==null)part.bounds=renderedBounds(part.mesh,part.start,part.end);
  return rayMeshContact(ray,part.bounds,max);
 },contactPassesThrough(s,target){
  if(s.seed!==contactWorld?.seed||s.settlementGen!==contactWorld?.settlementGen)return false;
  return target.sel==='node'?resourceCover.has(target.id):contactPassThrough.has(target.sel+':'+target.id);
 },structureContact(s,ray,max){
  if(!ray||!contactWorld||s.seed!==contactWorld.seed||s.settlementGen!==contactWorld.settlementGen)return null;
  let depth=max,best=null;
  for(const part of contactBlockers){
   const t=rayMeshContact(ray,part,depth);
   if(t<depth){depth=t;best=part.inspection??null;}
  }
  return best;
 },contactBoundary(s,ray,max){
  if(s.seed!==contactWorld?.seed)return max;
  let t=max;
  for(const part of contactBlockers)t=Math.min(t,rayMeshContact(ray,part,t));
  return t<max?t+.055:max;
 },draw(ctx,s,...args){
  return withBuildingQueries(s,()=>withRealmRenderQueries(s,()=>withVolumeRenderQueries(s,()=>draw(ctx,s,...args))));
 }};
 function draw(ctx,s,p,cam,selection,units,t,combatTime=s.time,hudless=false,footsteps=[],pulse=null,construction=null){
  if(!ready())return false;
  const eye={...p,...units.get(p.id)},c=realmClimate(s),heraldry=factionVisuals(s);
  const heights=new WeakMap();
  const visualHeight=(o,offset=0)=>{
   if(offset!==0||!o||typeof o!=='object')return realmVisualHeight(s,o,offset);
   const q=heights.get(o);
   if(q&&q.sneaking===o.sneaking&&q.x===o.x&&q.y===o.y)return q.z;
   const z=realmVisualHeight(s,o);heights.set(o,{sneaking:o.sneaking,x:o.x,y:o.y,z});return z;
  };
  const tactical=!!cam.commandTopDown,commandSolids=backend.kind==='webgl'&&!backend.software?[]:null;
  if(!cam.spectator&&!cam.fp?.third)cam.h3=cam.fp?visualHeight(eye,realmSneaking(s,eye)?.61:.80):reliefCenter(s,cam,eye);
  cam.cavityCut=!cam.fp&&Number.isFinite(eye.excavationZ)?{x:eye.x,y:eye.y,z:eye.excavationZ*reliefVertical(s)+.67,
   r:s.settlementGen>=11?Math.min(8,2.2+Math.max(0,reliefHeight(s,eye.x,eye.y)-eye.excavationZ*reliefVertical(s))):1.22}:null;
  const softGPU=backend.kind==='webgl'&&backend.software;
  if(backend.kind==='webgl'){
   // CPU rasterizers can expose WebGL, but full-density rendering stalls
   // input on them. Reduce world pixels only; UI/input retain full size.
   const limit=!direct||hudless&&!cam.spectator?Infinity:softGPU?310000:cam.handheld?650000:cam.mist?.mode==='low'?850000:Infinity;
   const scale=Math.min(1,Math.sqrt(limit/Math.max(1,canvas.width*canvas.height)));
   const width=Math.max(1,Math.round(canvas.width*scale)),height=Math.max(1,Math.round(canvas.height*scale));
   if(surface.width!==width)surface.width=width;
   if(surface.height!==height)surface.height=height;
   if(direct){
    const w=cam.w+'px',h=cam.h+'px';
    if(surface.style.width!==w)surface.style.width=w;
    if(surface.style.height!==h)surface.style.height=h;
   }
  }
  const rx=Math.floor(cam.x/8)*8+4,ry=Math.floor(cam.y/8)*8+4;
  const region={x:rx,y:ry,mist:cam.mist,r:cam.fp?(backend.kind==='webgl'?Math.min(VIEW_FAR-2,Math.max(46,(cam.mist?.outer??70)+4)):23):Math.min(92,Math.ceil((cam.w+cam.h/.72)*.36/cam.scale)+12)};

  const calendar=Math.floor(realmCalendarTime(s)/DAY*4);
  const terrainGeo=g=>[g?.version,g?.drift,g?.revision];
  const environment=JSON.stringify([s.seed,s.settlementGen,s.basinRelief,s.biomeEcology,s.volumetricTerrainVersion,s.waterVolumeVersion,s.waterBodyVolume,s.waterPacking,terrainGeo(s.geology),
   (s.atlas??[]).map(a=>[a.seed,a.dx,a.dy,a.l,a.t,a.r,a.b,a.west,a.east,a.north,a.south,terrainGeo(a.geology)]),
   c.index,c.blendTo,Math.round(c.blend*12),Math.round(c.snowCover*10)]);
  const fine=(x,y)=>backend.kind==='webgl'&&reliefBand(x,y,rx,ry,16)!=='out';
  const resourceArtBand=cam.mist?.mode==='low'?0:cam.fp?1:cam.scale>=22?2:3;
  const lowFoliage=cam.handheld||cam.mist?.mode==='low'||softGPU||backend.kind!=='webgl',showFoliage=foliageVisible(cam),foliageRadii=foliageCacheRadii(lowFoliage,showFoliage);
  // Keep exact terrain below the character and simplify only distant
  // ground on the handheld CPU fallback. Heights still sample the same
  // world, and chart clipping, excavations, water and objects are unchanged.
  const lean=cam.handheld&&backend.kind==='canvas'&&!cam.fp;
  const ax=lean?Math.floor(eye.x/4)*4+2:0,ay=lean?Math.floor(eye.y/4)*4+2:0;
  const volumeLow=volumetricTerrainActive(s)&&(cam.handheld||softGPU||cam.mist?.mode==='low'||cam.scale<14);
  const coarse=(x,y)=>volumeLow?reliefBand(x,y,rx,ry,14)==='out':lean&&reliefBand(x,y,ax,ay,5)==='out';
  const roadArt=!cam.fp&&!cam.commandTopDown&&!cam.handheld&&cam.mist?.mode!=='low'&&cam.scale>=22;
  const style=(x,y,land)=>(land?[calendar,resourceArtBand,Number(roadArt),Number(lowFoliage),Number(showFoliage),...foliageRadii.map(r=>reliefBand(x,y,rx,ry,r))].join('/'):'-')+'/'+Number(fine(x,y))+'/'+Number(coarse(x,y));
  const key=[environment,calendar,resourceArtBand,roadArt,lowFoliage,showFoliage,fogStamp(cam.mist),rx,ry,region.r,p.role,s.mapRevision,p.fogRevision,s.soilPaintVersion??0,s.volumetricTerrain?.revision??0,s.volumetricFeatureRevision??0,volumeLow,lean,ax,ay].join('/');
  let shade,roads;
  const roadPainter=()=>roads??=createTerrainRoadPainter({
   see:(x,y)=>explored(p,x,y),diamond:(x,y)=>reliefDiamond(s,x,y),
   shade:shade??=makeGroundShading(s,c,Math.round(c.snowCover*10)/10)
  });
  const keepTerrain=backend.kind==='webgl'&&!softGPU&&!cam.spectator&&(cam.handheld||cam.mist?.mode!=='low');
  const budget=reliefBudget(cam.handheld||cam.mist?.mode==='low',backend.kind!=='webgl');
  if(keepTerrain)budget.retain=(cam.handheld?6:32)*1024*1024;
  if(!cam.fp&&!cam.spectator){
   budget.priorityKey=[Math.round(cam.scale),cam.w,cam.h,Number(tactical)].join('/');
   budget.visible=q=>{
    const v=reliefProject(cam,q.x+RELIEF_BATCH*.5,q.y+RELIEF_BATCH*.5,cam.h3??0),pad=cam.scale;
    return v.x>=-4*pad&&v.x<=cam.w+4*pad&&v.y>=-12*pad&&v.y<=cam.h+16*pad;
   };
  }
  const sizeBand=Math.floor(cam.scale/2),primerKey=[rx,ry,sizeBand,cam.fp?Math.round(cam.fp.yaw*3):'ortho',cam.w,cam.h].join('/');
  const prime=!cam.spectator&&(!primer||primer.world!==s||primer.hero!==p||primer.key!==primerKey||
    primer.visible>0&&primer.pending>0&&(primer.shown+primer.detail)<primer.visible*.88);
  // When the view opens on cold terrain, reserve most of the first frames
  // for broad coverage. The viewer's exact patch is still immediate, and
  // neighboring detail gets a regular turn even during continued movement.
  if(prime){
   const cadence=2;
   budget.overviewFirst=(primer?.turn??0)%cadence!==cadence-1;
  }
  const frame=schedule(s,p,region,key,cam,budget,{
   plan:edits=>reliefPlan(s,p,region,cam,edits,environment,style),
   prefetch:volumetricTerrainActive(s)&&!cam.spectator?(pending,cache)=>meshWorker.prefetch(s,p,c,pending,cache,fine,coarse):null,
   build:(q,old,force)=>{
    const hexDetail=fine(q.x,q.y),leanTerrain=coarse(q.x,q.y);
    let mesh=old?.groundStamp===q.groundStamp&&old.hexDetail===hexDetail&&old.leanTerrain===leanTerrain?old.mesh:null;
    if(!mesh){
     const streamed=volumetricTerrainActive(s)&&!cam.spectator?meshWorker.take(q,hexDetail,leanTerrain,force):null;
     if(streamed===false)return null;
     mesh=streamed?.mesh;
     if(!mesh){
      shade??=makeGroundShading(s,c,Math.round(c.snowCover*10)/10);
      mesh=buildHexGround(s,shade,reliefCells(q.x,q.y,q.ground),hexDetail,p,leanTerrain);
     }
    }
    return {mesh,hexDetail,leanTerrain,
     scenery:paintLand(s,p,cam,c,region,reliefCells(q.x,q.y,q.land),roadPainter,lowFoliage)};
   }
  });
  canvas.dataset.terrainChunkShape=volumetricTerrainActive(s)?'marching-cubes':'hex';canvas.dataset.reliefPending=String(frame.pending);canvas.dataset.reliefNear=String(frame.local);canvas.dataset.reliefFar=String(frame.far);canvas.dataset.reliefWorker=meshWorker.running?'active':'fallback';canvas.dataset.reliefWorkerUsed=String(meshWorker.used);

  const resourcePass=backend.kind==='webgl'&&!softGPU&&!cam.fp&&!tactical&&!cam.handheld&&cam.mist?.mode!=='low'?
   {max:4,ms:2,build:(q,mesh)=>earlyReliefScenery(s,p,cam,c,region,q,mesh)}:null;
  const overview=cam.spectator?null:terrainOverview(s,p,frame,cam,c,lean||softGPU||cam.handheld||cam.mist?.mode==='low',resourcePass);
  if(overview){
   primer={world:s,hero:p,key:primerKey,pending:overview.pending,visible:overview.visible,shown:overview.shown,detail:overview.detail,turn:prime?(primer?.turn??0)+1:0};
   const data=canvas.dataset;
   for(const [key,n] of [['Pending',overview.pending],['Visible',overview.visible],['Shown',overview.shown],
    ['Detail',overview.detail],['Work',overview.work],['Reused',overview.used]]){
    const name='reliefOverview'+key,value=String(n);
    if(data[name]!==value)data[name]=value;
   }
  }
  const oldWater=waterCache?.backend===backend&&waterCache.world===s&&waterCache.hero===p;
  if(!oldWater){waterCache?.clear();waterCache=waterDrawCache(backend);waterCache.world=s;waterCache.hero=p;}
  if(groupScope!==frame.scope){groups.clear();groupScope=frame.scope;}
  const keeping=keepTerrain?(cam.handheld?4:20)*1024*1024:0;
  const mistStamp=fogStamp(cam.mist),sceneryDirty=frame.changed||terrainMist!==mistStamp||!oldWater||overview?.propsChanged||keptTerrain!==keeping;
  keptTerrain=keeping;
  if(sceneryDirty){
   terrainMist=mistStamp;sceneryOuter=new Set();
   const outer=sceneryOuter;
   falls=[];contactRoots=new Map();
   for(const q of frame.active.values()){
    for(const [id,part] of q.scenery.contacts)contactRoots.set(id,{bounds:part});
    for(const item of q.scenery.falls)falls.push(item);
    for(const item of q.scenery.outer??[]){
     const rich=outer.has(item.key),f=rich?item.b:item.a;if(f)falls.push(f);
     contactRoots.set(item.key,{bounds:rich?item.richContact:item.plainContact});
    }
   }
  }
  if(sceneryDirty&&overview?.early?.size)for(const e of overview.early.values())
   for(const [id,part] of e.scenery.contacts)if(!contactRoots.has(id))contactRoots.set(id,{bounds:part});
  const wayfarer=!cam.fp&&!tactical;
  const artMesh=(mesh=new RealmMesh())=>{mesh.wayfarer=wayfarer;return mesh;};
  const carriers=constructionCarriers(s),scene=backend.kind==='webgl'&&(!cam.handheld||!softGPU)?new StagedRealmMesh(dynamicStores[nextDynamicStore++&1],(cam.handheld?8:16)*1024*1024,backend.packedFaces):new RealmMesh(),fading=new RealmMesh(),souls=new RealmMesh(),cameraCover=new RealmMesh(),spectral=[],floors=new Map(),labels=[],advisors=[],captainLabels=[],wards=[],entranceLabels=[],rescueLabels=[],lightBuildings=[],z=cam.fp?22:cam.scale;
  artMesh(scene);artMesh(fading);
  const inView=o=>{
   if(!fogShown(cam.mist,o.x,o.y,2))return false;
   if(cam.fp)return Math.hypot(o.x-cam.x,o.y-cam.y)<region.r-4;
   const a=o.x-cam.x,b=o.y-cam.y,sx=cam.w*.5+(tactical?a:a*Math.SQRT1_2-b*Math.SQRT1_2)*cam.scale; if(!(sx>-110&&sx<cam.w+110))return false; const d=reliefProject(cam,o.x,o.y,tactical?0:visualHeight(o));return d.y>-130&&d.y<cam.h+120;
  };
  const visible=o=>chartedWorld(p,o.x,o.y)&&frame.loaded(Math.floor(o.x),Math.floor(o.y))&&inView(o);
  const showStructure=o=>eye.inside===o.id||realmShowsStructure(eye,o,p)&&inView(o);
  const sightOn=s.realmSight===1,sightKey=sightViewKey(s,eye);
  clearance.begin(sightKey+'/'+Number(!!cam.fp),t/REALM_PLAY_RATE);
  const feet=visualHeight(eye);
  const viewRelief=!tactical&&!cam.fp&&z>=7&&!cam.cavityCut&&!cam.spectatorFlight;
  if(viewRelief){
   const stamp=[sightKey,p.fogRevision,s.mapRevision,s.fineSnowRevision,frame.loaded(Math.floor(eye.x+2),Math.floor(eye.y+2))].join('/');
   const old=terrainCoverSample,now=t/REALM_PLAY_RATE;
   if(!old||old.stamp!==stamp||Math.hypot(eye.x-old.x,eye.y-old.y)>.14||Math.abs(feet-old.feet)>.10||now-old.now>.2){
    const hasSnow=s.fineSnowVersion===1&&s.fineSnow&&s.fineSnowRevision>0,vertical=reliefVertical(s);
    const heightAt=(x,y)=>{
     const base=reliefHeight(s,x,y);if(!hasSnow)return base;
     const [q,r]=terrainHex(x,y);
     return fineSnowUnits(s,q,r)>0?base+fineSnowSurface(s,q,r).depth*vertical:base;
    };
    const blocked=terrainBlocksCamera(eye,feet,heightAt,(x,y)=>chartedWorld(p,x,y)&&frame.loaded(Math.floor(x),Math.floor(y)));
    terrainCoverSample={stamp,x:eye.x,y:eye.y,feet,now,blocked};
   }
  }else terrainCoverSample=null;
  cam.viewCut=clearance.terrain(eye,feet,terrainCoverSample?.blocked);
  if(!viewRelief)cam.viewCut=null;
  // The cover pass can be clicked through, but is still solid for
  // physical collision, sight checks and authoritative interactions.
  const heroPoint=!cam.fp?reliefProject(cam,eye.x,eye.y,feet+.50):null;
  const objectCut=!tactical&&!!heroPoint&&z>=8&&!cam.spectatorFlight&&!eye.bridgeUnder&&
   heroPoint.x>=-24&&heroPoint.x<=cam.w+24&&heroPoint.y>=-24&&heroPoint.y<=cam.h+24;
  if(!objectCut)clearance.clearObjects();
  const crouch=realmSneaking(s,eye),smallBody=!!(eye.rescue||eye.rest?.settled);
  const bodyScale=(eye.child?.67:1)*(crouch?.68:1);
  const canCoverObject=part=>objectBlocksCamera(eye,feet,part,smallBody,bodyScale);
  let probe=resourceProbe;
  if(objectCut){
   if(!probe||probe.roots!==contactRoots||probe.key!==sightKey||Math.abs(eye.x-probe.x)+Math.abs(eye.y-probe.y)>.045||
     Math.abs(feet-probe.feet)>.035||probe.bodyScale!==bodyScale||probe.smallBody!==smallBody){
    const ids=new Set(),xx=Math.floor(eye.x),yy=Math.floor(eye.y);
    // Roots need to be in front, unless their canopy overhangs. Bound the
    // narrow phase by footprint, irrespective of map size or zoom.
    for(let j=-3;j<=10;j++)for(let i=-3;i<=10;i++){
     if(Math.abs(i-j)>5)continue;
     const id=cellKey(xx+i,yy+j),part=contactRoots.get(id)?.bounds;
     if(part&&canCoverObject(part))ids.add(id);
    }
    resourceProbe=probe={roots:contactRoots,key:sightKey,x:eye.x,y:eye.y,feet,bodyScale,smallBody,ids};
   }
  }else resourceProbe=null;
  const previousResources=resourceCover;
  resourceCover=new Map();
  if(objectCut)for(const id of new Set([...probe.ids,...previousResources.keys()])){
   const part=contactRoots.get(id)?.bounds;if(!part)continue;
   const alpha=clearance.object('node:'+id,probe.ids.has(id));
   if(alpha<1)resourceCover.set(id,{part,alpha});
  }
  const changedMask=previousResources.size!==resourceCover.size||
   [...resourceCover].some(([id,row])=>previousResources.get(id)?.part!==row.part);
  if(sceneryDirty||changedMask||overview?.changed){
   const masked=new Map();
   for(const {part} of resourceCover.values()){
    const spans=masked.get(part.mesh)??[];spans.push(part);masked.set(part.mesh,spans);
   }
   for(const ranges of masked.values())ranges.sort((a,b)=>a.start-b.start);
   const patches=groupRelief(frame.active,groups,sceneryOuter,masked,overview?.groups,keeping);
   patches.scope=frame.scope;patches.keepBytes=keeping;
   if(overview?.early?.size){
    for(const [id,e] of overview.early)if(e.scenery.model.values.length){
     const name='early-resource:'+id,mesh=e.scenery.model,spans=masked.get(mesh);
     patches.set(name,uncoveredScenery(mesh,spans));patches.resident.add(name);
    }
   }
   if(cam.spectator)canvas.dataset.scenicPreview=String(coverScenicTerrain(s,c,frame,region,patches));
   else if(canvas.dataset.scenicPreview!==undefined)delete canvas.dataset.scenicPreview;
   backend.setTerrain(blank,cam.mist?{...cam.mist,x:cam.mist.sx,y:cam.mist.sy}:null,patches);
   canvas.dataset.terrainVertices=String([...patches.values()].reduce((n,m)=>n+m.values.length,0)/6);
  }
  if(frame.changed||version!==key||!oldWater){waterCache.stream(region,frame.active);version=key;}
  waterCache.update(s,p,t,cam,eye);
  waterCache.drawJets(scene,reliefVertical(s));
  if(!snowCache||snowCache.backend!==backend){
   snowCache?.cache.clear();snowCache={backend,cache:voxelSnowDrawCache(backend)};
  }
  const snowBatches=snowCache.cache.update(s,p,cam,frame)??0;
  if(canvas.dataset.voxelSnowBatches!==String(snowBatches))canvas.dataset.voxelSnowBatches=String(snowBatches);
  let fadedBuildings=0,clearDoors=0,roomCutRadius=0,fadedObjects=resourceCover.size;
  const coveredResourcePulse=pulse?.sel==='node'?resourceCover.get(pulse.id):null;
  for(const [id,{part,alpha}] of resourceCover){
   const start=cameraCover.values.length;
   appendReliefRange(cameraCover,part.mesh,part.start,part.end,alpha,backend.kind==='canvas');
   if(!hudless&&coveredResourcePulse&&id===pulse.id&&pulse.ink&&seenAtForResourcePulse(pulse))brightenContact(cameraCover,start,pulse.ink);
  }
  function seenAtForResourcePulse(v){
   return visible(v)&&(!sightOn||realmCanSee(s,eye,v,standingTimber(v.kind)?{treeTarget:v.id}:undefined));
  }
  const appendCovered=(model,alpha,dither=false)=>{
   const start=cameraCover.opacity.length;cameraCover.append(model);
   for(let i=start;i<cameraCover.opacity.length;i++)cameraCover.opacity[i]*=alpha;
   if(dither)markCameraDither(cameraCover,start);
   return start*18;
  };
  const seenMemo=new WeakMap();
  const seenAt=(o,options)=>{
   if(options||!o||typeof o!=='object')return visible(o)&&(!sightOn||realmCanSee(s,eye,o,options));
   const old=seenMemo.get(o);
   if(old&&old.x===o.x&&old.y===o.y&&old.sneaking===o.sneaking&&old.revision===s.mapRevision)return old.seen;
   const seen=visible(o)&&(!sightOn||realmCanSee(s,eye,o));
   seenMemo.set(o,{x:o.x,y:o.y,sneaking:o.sneaking,revision:s.mapRevision,seen});return seen;
  };
  const fade=(cache,objects,allow=seenAt)=>cache(sightKey,t/REALM_PLAY_RATE,objects.filter(o=>allow(o)),{instant:!sightOn});
  const withSightAlpha=(alpha,paint)=>{
   const target=alpha<.995?fading:scene,from=target.opacity.length;
   paint(target);
   if(target===fading)for(let i=from;i<target.opacity.length;i++)target.opacity[i]*=alpha;
  };
  contactThings=new Map();contactBlockers=[];contactPassThrough.clear();contactWorld=s;
  const contact=(mesh,o,types,paint,canPick=true)=>{
   const start=mesh.used??mesh.values.length;paint();const end=mesh.used??mesh.values.length;
   if(canPick&&o.id!=null&&end>start)for(const type of types)contactThings.set(type+':'+o.id,{mesh,start,end});
   if(canPick&&contactMatches(pulse,o,...types))brightenContact(mesh,start,pulse.ink);
  };
  if(pulse?.sel==='node'&&!hudless&&!coveredResourcePulse){
   const row=contactRoots.get(pulse.id)?.bounds;
   if(row&&seenAt(pulse,standingTimber(pulse.kind)?{treeTarget:pulse.id}:undefined))
    appendContact(scene,row.mesh,row.start,row.end,pulse.ink);
  }
  const objectAlpha=(id,part,allow=true)=>{
   if(!objectCut)return 1;
   const alpha=clearance.object(id,allow&&!!part&&canCoverObject(part));
   if(alpha<1)fadedObjects++;
   return alpha;
  };
  // The same rendered frame owns both the cover mask and hit geometry.
  // Keep exact contact triangles for other queries.
  const paintProp=(id,o,paint,{model=null,bounds=null,alpha=1,seen=true,types=[],reach=12}={})=>{
   const retained=!!model;
   if(objectCut&&(clearance.hasObject(id)||seen&&distance(eye,o)<reach)){
    if(!model){model=artMesh();paint(model);}
    const opacity=objectAlpha(id,seen?(bounds??renderedBounds(model)):null);
    if(opacity<1){
     contact(cameraCover,o,types,()=>appendCovered(model,opacity*alpha,backend.kind==='canvas'),seen);
     if(!eye.inside&&seen&&o.id!=null)for(const type of types)contactPassThrough.add(type+':'+o.id);
     return opacity;
    }
   }
   if(retained&&commandSolids&&alpha>=.995&&model.values.length&&!contactMatches(pulse,o,...types)){
    commandSolids.push(model);
    if(seen&&o.id!=null)for(const type of types)contactThings.set(type+':'+o.id,{mesh:model,start:0,end:model.values.length});
   }else withSightAlpha(alpha,mesh=>contact(mesh,o,types,()=>model?mesh.append(model):paint(mesh),seen));
   return 1;
  };
  if(falls.length)falls=falls.filter(q=>{
   if(combatTime>=q.node.fellAt+TREE_FALL_SECONDS)return false;
   if(seenAt(q))paintProp('fall:'+q.x+':'+q.y,q,mesh=>addFallingTreeModel(mesh,q.node,q.x,q.y,reliefHeight(s,q.x,q.y),q.v,c,combatTime,q.detail));
   return true;
  });
  if(wayfarer&&!hudless&&!construction?.ghost&&!eye.inside&&z>=8&&selection?.id&&
    (selection.sel==='project'||selection.sel==='building'||selection.sel==='door')){
   const lot=selection.sel==='project'?s.construction?.[selection.id]:s.buildings[selection.id];
   if(lot&&showStructure(lot)&&explored(p,lot.x,lot.y)){
    const flag=lot.type==='flag'?lot.id:lot.flag;
    const tint=selection.sel==='project'?'#e4bd78':heraldry.banner(flag)?.color??'#d9e7c1';
    addWayfarerClaimLot(fading,lot,(x,y)=>reliefHeight(s,x,y),
     t=>explored(p,t.x,t.y)&&fogShown(cam.mist,t.x,t.y,1)&&frame.loaded(Math.floor(t.x),Math.floor(t.y)),tint);
   }
  }
  for(const id of siteModels.keys())if(!s.construction?.[id])siteModels.delete(id);
  for(const job of Object.values(s.construction??{}))if(showStructure(job)){
   const h=reliefHeight(s,job.x,job.y),phase=buildingConstructionVisual(job),existing=s.buildings[job.target];
   const authored=(wayfarer||cam.fp)&&z>=11&&distance(eye,job)<(cam.handheld?15:25);
   const factionColor=job.type==='flag'?(job.heraldry?.color??(heraldry.banner(job.id)??heraldry.banner(job.flag))?.color):null;
   const snow=authored?Math.round(c.snowCover*10)/10:0;
   const stamp=[siteArtStamp(job,phase,existing),h,authored,factionColor,snow].join('/');
   let row=siteModels.get(job.id);
   if(row?.stamp!==stamp){
    const model=new RealmMesh();
    if(!authored||!addWayfarerConstruction(model,job,h,phase,existing,()=>{
     const shell=artMesh(),b={...job,hp:1,noSign:true,...(phase<1?{door:{hp:0}}:null),...(factionColor?{factionColor}:null)};
     addBuildingModel(shell,b,h,null,houseSpec(s,b),snow,true);
     return shell;
    },houseSpec(s,job)))addConstructionArt(model,job,h,phase,existing);
    row={stamp,model};siteModels.set(job.id,row);
   }
   if(commandSolids&&!contactMatches(pulse,job,'project')){commandSolids.push(row.model);contactThings.set('project:'+job.id,{mesh:row.model,start:0,end:row.model.values.length});}
   else contact(scene,job,['project'],()=>scene.append(row.model));
  }
  const redPart=(part,alpha)=>{
   if(!part||!(alpha>.005))return;
   const {mesh,start=0,end=mesh.values.length}=part,v=mesh.values;
   for(let i=start;i<end;i+=18){
    for(let j=i;j<i+18;j+=6)fading.values.push(v[j],v[j+1],v[j+2]+.012,.98,.075,.057);
    fading.layers.push(mesh.layers[i/18]);fading.opacity.push((mesh.opacity[i/18]??1)*alpha);
   }
  };
  if(!hudless&&construction){
   for(const q of construction.nodes.values())if(seenAt(q,standingTimber(q.kind)?{treeTarget:q.key}:undefined))
    redPart(contactRoots.get(q.id??q.key)?.bounds,q.alpha*(resourceCover.get(q.id??q.key)?.alpha??1));
   const g=construction.ghost;
   if(g&&visible(g)){
    const h=reliefHeight(s,g.x,g.y);
    const stamp=[g.type,g.x,g.y,g.angle,g.radius,g.roomDesign,g.roomVariant,g.interiorVariant,g.factionColor,h,wayfarer].join('/');
    if(stamp!==constructionGhostModel?.stamp){
     const model=artMesh();addBuildingModel(model,{...g,noSign:true},h+.012,null,houseSpec(s,g),0,wayfarer);
     constructionGhostModel={stamp,model};
    }
    const from=fading.opacity.length;fading.append(constructionGhostModel.model);
    for(let i=from;i<fading.opacity.length;i++)fading.opacity[i]*=construction.valid?.36:.21;
   }
  }
  let reliefArtBudget=1;
  const featureGround=(x,y)=>reliefHeight(s,x,y);
  const landIndex=reliefEditIndex(s);
  const landArtStamp=(x,y,r=2,x1=x,y1=y)=>{
   let change=landIndex.fallback??0;
   const a=Math.floor((Math.min(x,x1)-r)/RELIEF_BATCH),b=Math.floor((Math.max(x,x1)+r)/RELIEF_BATCH),
    c=Math.floor((Math.min(y,y1)-r)/RELIEF_BATCH),d=Math.floor((Math.max(y,y1)+r)/RELIEF_BATCH);
   for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)
    change=Math.max(change,reliefLocalGroundStamp(landIndex,i*RELIEF_BATCH,j*RELIEF_BATCH));
   return environment+'/'+change;
  };
  const visibleBuildings=Object.values(s.buildings).filter(b=>!b.fortWall&&showStructure(b));
  // Distant structures retain the original LOD. Limit dense authored shells
  // independently of interiors, doors, light and collision.
  const shellLimit=cam.handheld||cam.mist?.mode==='low'?4:8;
  const shells=new Set(wayfarer?visibleBuildings.filter(b=>b.hp>0&&b.type!=='well'&&b.type!=='flag'&&distance(eye,b)<17)
   .map(b=>({id:b.id,gap:distance(eye,b)-(buildingModels.get(b.id)?.model.wayfarerShell ? .4 : 0)}))
   .sort((a,b)=>a.gap-b.gap||String(a.id).localeCompare(String(b.id))).slice(0,shellLimit).map(b=>b.id):[]);
  for(const b of visibleBuildings){
   if(b.hp>0&&(z>=7||cam.fp))lightBuildings.push(b);
   const spec=houseSpec(s,b),presentation=roomPresentation(s,b,eye,z,!!cam.fp);
   const roomView=presentation?.mode==='inside'?{...presentation,...(b.type==='jail'&&!cam.fp?{cutaway:true}:{}),fullHeight:!!cam.fp,...(b.type==='tavern'?{tavernRoom:b.tavernRoomView?.own?.room??Object.entries(b.tavernLodging??{}).find(([,q])=>q.actor===eye.id)?.[0]}:{})}:presentation;
   const story=s.roomArchitecture===1?(roomView?.story??null):cam.fp?(eye.inside===b.id?houseLevel(eye):null):
    spec?houseView(b,eye,z):eye.inside===b.id||b.door?.open&&distance(eye,b)<4?0:null;
   floors.set(b.id,roomView?.mode==='facade'?0:story);
   const h=reliefHeight(s,b.x,b.y),snow=Math.round(c.snowCover*10)/10,factionColor=b.type==='flag'?heraldry.banner(b.id)?.color:null;
   const posters=b.type==='tavern'&&(story!=null||roomView?.furniture)?noticePosterStages(b,s.adventureView):[];
   const stamp=[posters.join(','),s.seed,b.id,b.type,b.x,b.y,b.hp===0,b.radius,b.roomDesign,b.roomVariant,b.roomLayout,b.interiorVariant,b.angle,b.facing,h,story,roomView?.mode,roomView?.cutaway,roomView?.fullHeight,roomView?.tavernRoom,spec?.variant,spec?.stories,
    story==null&&!roomView?null:b.furnishingRevision??0,b.openTent,b.campTent?.kind,b.campTent?.race,b.campTent?.variant,b.campTent?.legacy,b.door?.open,b.door?.hp===0,b.door?.locked,b.door?.concealed,b.door?.crevice,b.businessHiring,!!b.jailCells?.[0]?.locked,!!b.jailCells?.[1]?.locked,snow,factionColor,wayfarer,shells.has(b.id)].join('/');
   let prior=buildingModels.get(b.id);
   const desired=b.hp>0&&(story!=null||cam.fp&&distance(eye,b)<12||
    z>=(prior?.detail?19:22)&&distance(eye,b)<(prior?.detail?17:14));
   if(prior?.stamp!==stamp||prior.detail!==desired&&reliefArtBudget>0){
    const detail=desired&&(story!=null||prior?.detail||reliefArtBudget-->0);
    const model=artMesh(),doorMesh=new RealmMesh();
    model.wayfarerShell=shells.has(b.id);
    const artBuilding=b.type==='tavern'?{...b,noticePosterStages:posters}:factionColor?{...b,factionColor}:b;
    addBuildingModel(model,artBuilding,h,story,spec,snow,!!detail,roomView,doorMesh);
    prior={stamp,model,doorMesh,detail:!!detail};
    if(buildingModels.size>180&&!buildingModels.has(b.id))buildingModels.delete(buildingModels.keys().next().value);
    buildingModels.set(b.id,prior);
   }
   const solid=b.type!=='flag'&&b.type!=='well'&&b.hp>0;
   const bounds=solid?(prior.contactBounds??=renderedBounds(prior.model)):null;
   const canCover=!tactical&&s.roomArchitecture===1&&!cam.fp&&z>=7&&!eye.inside&&solid&&distance(eye,b)<b.radius+14;
   const alpha=clearance.building(b.id,canCover&&buildingBlocksCamera(eye,feet,bounds),eye.inside===b.id);
   const localParts=new Map();
   if(objectCut&&eye.inside===b.id){
    const known=prior.fixtureBounds??=new Map();
    for(const part of prior.model.contactParts??[]){
     if(part.sel!=='furniture')continue;
     let bounds=known.get(part);
     if(!bounds){bounds=renderedBounds(prior.model,part.start,part.end);known.set(part,bounds);}
     const coverage=objectAlpha('interior:'+b.id+':'+part.id,bounds);
     if(coverage<1)localParts.set(part,coverage);
    }
   }
   const wallRange=prior.model.roomWall;
   let wallCut=null;
   if(objectCut&&eye.inside===b.id&&wallRange){
    const wallBounds=prior.wallBounds??=renderedBounds(prior.model,wallRange.start,wallRange.end);
    const height=smallBody?.38:actorVisualHeight(eye,s.seed)*(crouch?.72:1);
    const shape=roomWallWindow(eye,feet,height,wallBounds);
    const amount=clearance.roomWall(b.id,!!shape);
    if(shape){prior.lastRoomRadius=shape.radius;prior.lastRoomDepthBias=shape.depthBias;}
    if(amount>0&&prior.lastRoomRadius){
     const cut={x:eye.x,y:eye.y,z:feet+height*.50,radius:prior.lastRoomRadius,depthBias:prior.lastRoomDepthBias,amount};
     const cached=prior.roomSplit;
     if(!cached||Object.keys(cut).some(k=>cut[k]!==cached.cut[k]))
      prior.roomSplit={cut,...splitRoomWall(prior.model,wallRange,cut)};
     wallCut=prior.roomSplit;
     if(wallCut.cover.opacity.length)roomCutRadius=cut.radius;
    }
   }
   const staticShell=commandSolids&&alpha>=1&&!localParts.size&&!wallCut&&!(pulse?.id===b.id||prior.model.contactParts?.some(part=>part.id===pulse?.id||part.id===pulse?.furniture));
   let modelMesh=scene,buildStart=scene.values.length;
   if(alpha<1){
    fadedBuildings++;modelMesh=cameraCover;
    contactPassThrough.add('building:'+b.id);
    contact(cameraCover,b,['building'],()=>{buildStart=appendCovered(prior.model,alpha);});
   }
   else if(staticShell){
    commandSolids.push(prior.model);
    contactThings.set('building:'+b.id,{mesh:prior.model,start:0,end:prior.model.values.length});
   }else if(!localParts.size&&!wallCut)contact(scene,b,['building'],()=>scene.append(prior.model));
   else contact(scene,b,['building'],()=>{
    let from=0;
    const ranges=[...localParts];
    if(wallCut)ranges.push([wallRange,1]);
    ranges.sort((a,b)=>a[0].start-b[0].start);
    for(const [part,opacity] of ranges){
     appendReliefRange(scene,prior.model,from,part.start);
     if(part===wallRange){
      scene.append(wallCut.solid);
      appendCovered(wallCut.cover,1,backend.kind==='canvas');
      from=part.end;continue;
     }
     const start=cameraCover.values.length;
     appendReliefRange(cameraCover,prior.model,part.start,part.end,opacity,backend.kind==='canvas');
     if(!hudless&&(contactMatches(pulse,part,part.sel)||pulse?.sel==='bed'&&pulse.furniture===part.id))
      brightenContact(cameraCover,start,pulse.ink);
     from=part.end;
    }
    appendReliefRange(scene,prior.model,from);
   });
   if(bounds){
    if(alpha>=1){
     const opaque=wallCut?(wallCut.contactBounds??=roomWallContactBounds(prior.model,wallRange,wallCut)):[bounds];
     for(const part of opaque){
      part.inspection??={id:b.id,sel:'building',x:b.x,y:b.y};contactBlockers.push(part);
     }
    }
    for(const part of prior.model.contactParts??[]){
     // Interior fixtures can be viewed from within, not actuated through
     // a wall from another room. Keep visibility and authority unchanged.
     if(part.sel==='furniture'&&eye.inside!==b.id)continue;
     contactThings.set(part.sel+':'+part.id,{mesh:prior.model,start:part.start,end:part.end});
     if(!localParts.size&&!wallCut&&(contactMatches(pulse,part,part.sel)||pulse?.sel==='bed'&&pulse.furniture===part.id))
      brightenContact(modelMesh,buildStart+part.start,pulse.ink,buildStart+part.end);
     else if((localParts.size||wallCut)&&!localParts.has(part)&&(contactMatches(pulse,part,part.sel)||pulse?.sel==='bed'&&pulse.furniture===part.id)){
      const skipped=[...localParts.keys()].reduce((n,q)=>n+(q.end<=part.start?q.end-q.start:0),0);
      const clipped=wallCut&&wallRange.end<=part.start?wallRange.end-wallRange.start-wallCut.solid.values.length:0;
      brightenContact(scene,buildStart+part.start-skipped-clipped,pulse.ink,buildStart+part.end-skipped-clipped);
     }
    }
   }
   if(prior.doorMesh?.values.length){
    if(alpha<1||roomView?.mode==='inside')clearDoors++;
    // Only the shell participates in cutaway coverage. The door is normal
    // opaque scene geometry (including depth, lighting, fog and interaction).
    const model=prior.doorMesh,from=scene.values.length;
    if(commandSolids&&!contactMatches(pulse,b,'door')&&!model.contactParts?.some(part=>part.id===pulse?.id||part.id===pulse?.furniture))commandSolids.push(model);else scene.append(model);
    const doorBounds=prior.doorBounds??=renderedBounds(model);
    doorBounds.inspection??={id:b.id,sel:'building',x:b.x,y:b.y};contactBlockers.push(doorBounds);
    for(const part of model.contactParts??[])contactThings.set(part.sel+':'+part.id,{mesh:model,start:part.start,end:part.end});
    if(contactMatches(pulse,b,'door'))brightenContact(scene,from,pulse.ink);
   }
   const yard=b.hp>0&&b.yardClutter&&b.yardClutter.kind!=='handcart'&&yardPropAt(b);
   if(yard&&(z>=8||cam.fp)&&seenAt(yard)&&distance(eye,yard)<105&&!roadAt(s,Math.floor(yard.x),Math.floor(yard.y))){
    const ground=reliefHeight(s,yard.x,yard.y),mark=[yard.x,yard.y,yard.angle,yard.kind,yard.variant,ground,wayfarer].join('/');
    if(prior.yardStamp!==mark){prior.yardStamp=mark;prior.yardModel=artMesh();addYardProp(prior.yardModel,yard,ground);prior.yardBounds=null;}
    paintProp('yard:'+b.id,{...yard,id:'town-yard:'+b.id},null,{model:prior.yardModel,bounds:prior.yardBounds??=renderedBounds(prior.yardModel),types:['furniture']});
   }
   if(cam.fp&&story!==null&&!architectureTent(b)){
    // The orthographic cutaway removes the ceiling. Restore it above the
    // occupied floor in first person, leaving the actual stairwell open.
    const plane=h+((story+1)*ROOM_HEIGHT);
    const ascent=spec?.ramps?.find(r=>r.lower===story);
    const angle=b.angle??((b.facing??0)*Math.PI/2);
    const rect=(u,v,w,d)=>scene.box(b.x+u*Math.cos(angle)-v*Math.sin(angle),b.y+u*Math.sin(angle)+v*Math.cos(angle),plane,w,d,.075,'#6b5136',angle);
    const w=b.radius*.84,d=b.radius*.67;
    if(ascent){const lo=ascent.v-ascent.half-.07,hi=ascent.v+ascent.half+.07;
     if(lo>-d)rect(0,(lo-d)*.5,2*w,lo+d);if(hi<d)rect(0,(hi+d)*.5,2*w,d-hi);
    }else rect(0,0,2*w,2*d);
   }
   if(z>=16&&distance(eye,b)<20){const sign=entranceSign(b);if(sign)entranceLabels.push({sign,h});}
  }
  for(const o of Object.values(s.walls??{})){
   const d=Math.hypot(o.b.x-o.a.x,o.b.y-o.a.y),x=(o.a.x+o.b.x)*.5,y=(o.a.y+o.b.y)*.5;
   const stairFoot=o.stair?fortStair(o)?.foot:null;
   if(!showStructure({x,y,radius:d*.5+(o.stair?1.4:0)})&&
      !(stairFoot&&(showStructure(stairFoot)||showStructure({x,y,fortWall:o.id,fortHeight:FORT_DECK}))))continue;
   const gateClose=o.gate?.open&&o.gate.closeAt?Math.min(.96,Math.max(0,Math.round((s.time-o.gate.closeStart)/(o.gate.closeAt-o.gate.closeStart)*14)/14)):0;
   const h=reliefHeight(s,x,y),foot=stairFoot,
    footOffset=foot?reliefHeight(s,foot.x,foot.y)-h:0,towerActive=s.buildings[o.towerId]?.hp>0,
    fortDetail=z>=16&&distance(eye,o)<17,deckSurface=gutterDeckSurface(s,o),mark=[o.a.x,o.a.y,o.b.x,o.b.y,o.kind,o.walkable,h,footOffset,o.stair?.side,o.gate?.open,o.gate?.span,gateClose,towerActive,fortDetail,wayfarer,JSON.stringify(o),landArtStamp(o.a.x,o.a.y,3,o.b.x,o.b.y),deckSurface.kind].join('/');
   let row=wallModels.get(o.id);
   if(row?.mark!==mark){
    const model=artMesh();
    const wall={...o,towerActive,fortDetail,gateClose,fortFootOffset:footOffset};
    const fitted=fencedWorldFeature(wall)?addFittedFence(model,wall,featureGround):
      wayfarer&&!(o.gate&&(o.stair||towerActive))&&addFittedWall(model,wall,wallProfile(o,featureGround),100,h);
    if(!fitted)addWorldProp(model,'wall',wall,h);
    if(deckSurface.pace<1&&o.walkable&&!o.gate&&!towerActive)model.box(x,y,h+FORT_DECK+.004,d*.99,FORT_WIDTH*.72,.013,deckSurface.kind==='ice'?'#b9cdd4':deckSurface.kind==='snow'?'#e4e8e3':'#747f80',Math.atan2(o.b.y-o.a.y,o.b.x-o.a.x));
    if(!row&&wallModels.size>=320)wallModels.delete(wallModels.keys().next().value);
    row={mark,model};wallModels.set(o.id,row);
   }
   if(commandSolids&&!contactMatches(pulse,o,'wall'))commandSolids.push(row.model);else scene.append(row.model);
   const bounds=row.contactBounds??=renderedBounds(row.model);
   bounds.inspection??={id:o.id,sel:'wall',x,y};contactBlockers.push(bounds);
  }
  if(z>=8||cam.fp)for(const row of civicPenConstructionRows(s))if(visible(row)){
   const stage=worldFeatureStage(row.work,row.labor);
   if(row.kind==='trough')addPenTroughWork(scene,row,featureGround,stage);
   else addFittedFence(scene,{...row,gate:row.kind==='gate'?{span:'single'}:null},featureGround,stage);
  }

  if(z>=6||cam.fp){
   const shown=new Set();
   for(const t of (Array.isArray(s.subclassTrapRows)?s.subclassTrapRows:realmSubclassTrapView(s,eye)))if((!eye.inside||['collapseRubble','redrawGrid','marginPocket','deadZone'].includes(t.kind)&&t.inside===eye.inside)&&seenAt(t)){
    shown.add(t.id);const mark=[t.x,t.y,t.kind,t.radius,t.a?.x,t.a?.y,t.b?.x,t.b?.y,t.spent,t.cap,landArtStamp(t.a?.x??t.x,t.a?.y??t.y,Math.max(2,t.radius??0),t.b?.x??t.x,t.b?.y??t.y)].join('/');let cached=trapModels.get(t.id);
    if(cached?.mark!==mark){const model=artMesh();addReliefSubclassTrap(model,t,t.inside||Number.isFinite(t.excavationZ)?()=>visualHeight(t):featureGround);cached={mark,model};trapModels.set(t.id,cached);}
    if(commandSolids)commandSolids.push(cached.model);else scene.append(cached.model);
   }
   for(const id of trapModels.keys())if(!shown.has(id))trapModels.delete(id);
  }
  if(z>=6||cam.fp)for(const d of (Array.isArray(s.subclassGlassDropRows)?s.subclassGlassDropRows:realmSubclassGlassDropView(s,eye)))if(seenAt(d))addGlassChandelier(scene,d,visualHeight(d));
  if(!eye.inside&&(z>=6||cam.fp)){
   const detail=z>=12||cam.fp;
   for(const o of visibleCemeteryRows(s,eye,seenAt)){
    const h=featureGround(o.x,o.y),stage=worldFeatureStage(o.work,o.labor);
    const mark=[o.x,o.y,o.kind,o.state,cemeteryArtCount(o),h,detail,Boolean(o.type),o.angle,o.workMode,stage,landArtStamp(o.x,o.y,Math.max(3,o.radius??0))].join('/');
    let cached=cemeteryModels.get(o.id);
    if(cached?.mark!==mark){
     const model=artMesh();
     if(!detail||!addFittedGrave(model,{...o,stage},featureGround))addCemeteryArt(model,o,h,detail);
     if(!cached&&cemeteryModels.size>=192)cemeteryModels.delete(cemeteryModels.keys().next().value);
     cached={mark,model};cemeteryModels.set(o.id,cached);
    }
    if(commandSolids)commandSolids.push(cached.model);else scene.append(cached.model);
   }
  }

  if(z>=8||cam.fp)for(const prop of warCampObjects(s))if(visible(prop)&&distance(eye,prop)<105)
   paintProp('camp:'+(prop.id??prop.x+':'+prop.y+':'+prop.kind)+(prop.magicExtinguished?':out':''),prop,m=>{
    if(!addCampWork(m,prop,featureGround))addYardProp(m,prop,featureGround(prop.x,prop.y));
   },{reach:prop.kind==='warSite'?0:12});
  for(const id of buildingModels.keys()){
   const b=s.buildings[id];
   if(!b||Math.max(Math.abs(b.x-region.x),Math.abs(b.y-region.y))>region.r+2*SIDE)buildingModels.delete(id);
  }
  const same=o=>o.fortWall||!o.inside||floors.get(o.inside)===houseLevel(o)&&matchingHouseFloor(eye,o);
  const actorLens=cam.fp?perspectiveBasis(cam):null;
  const civicStalls=Object.values(s.people).filter(n=>n.hp>0&&n.civicStall&&!n.civicStall.counter&&
   (n.civicStall.phase==='open'||n.civicStall.phase==='pitch'&&Number.isFinite(n.civicStall.ready))).map(n=>n.civicStall);
  for(const a of [...playerStallMarks(s),...civicStalls])if(showStructure(a)){
   const start=a.pitchStarted??a.ready-1.9;
   const stage=a.phase==='pitch'?Math.max(25,worldFeatureStage(s.time-start,a.ready-start)):100;
   paintProp('stall:'+a.x+':'+a.y,a,m=>addFittedStall(m,a,featureGround,stage));
  }
  if(z>=8||cam.fp)for(const b of Object.values(s.boats??{}))if(boatSpec(b)&&distance(eye,b)<105&&seenAt(b)){const h=boatDeckZ(s,b)*reliefVertical(s);paintProp('boat:'+b.id,b,m=>drawBoatMesh(m,{...b,rowSeat:Object.values(s.players).find(p=>p.role===b.rower&&p.boatId===b.id)?.boatSeat,rowPhase:b.rowUntil>s.time?Math.sin(s.time*15):0},h),{types:['boat']});}
  if(z>=8||cam.fp)for(const {o:c,alpha,seen} of fade(sightCarts,bodyCartViews(s,units),o=>distance(eye,o)<105&&seenAt(o))){
   const h=roadSurfaceHeight(s,c.x,c.y)!=null?reliefTravelHeight(s,c.x,c.y):reliefHeight(s,c.x,c.y);
   const cargoAppearance=seen?bodyCartAppearance(s,c):undefined,cartArt={...c,cargoAppearance};
   let cartClear=1;
   if(c.driverRole)cartClear=paintProp('cart:'+c.id,c,m=>addYardProp(m,cartArt,h),{alpha,seen,types:['bodyCart']});
   else{
    const stamp=[s.seed,c.x,c.y,c.angle,c.variant,h,cartCargoStamp(cargoAppearance),wayfarer].join('/');
    let prior=bodyCartModels.get(c.id);
    if(prior?.stamp!==stamp){
     const model=artMesh();addYardProp(model,cartArt,h);prior={stamp,model};
     if(bodyCartModels.size>=180)bodyCartModels.clear();
     bodyCartModels.set(c.id,prior);
    }
    cartClear=paintProp('cart:'+c.id,c,null,{model:prior.model,bounds:prior.bounds??=renderedBounds(prior.model),alpha,seen,types:['bodyCart']});
   }
   if(seen&&c.bodyIds?.length){
    const a=c.angle??0;
    for(const [i,id] of c.bodyIds.entries()){
     const d=s.drops[id];if(!d?.corpse)continue;
     const offset=(i-(c.bodyIds.length-1)/2)*.15;
     const target=cartClear<1?cameraCover:scene,from=target.opacity.length;
     target.box(c.x-Math.sin(a)*offset,c.y+Math.cos(a)*offset,h+.39,.44,.14,.13,d.corpse.color??'#665c4b',a);
     if(target===cameraCover){
      for(let j=from;j<target.opacity.length;j++)target.opacity[j]*=cartClear*alpha;
      if(backend.kind==='canvas')markCameraDither(target,from);
     }
    }
   }
  }
  for(const id of outdoorFurnitureModels.keys())if(!Object.hasOwn(s.outdoorFurniture??{},id))outdoorFurnitureModels.delete(id);
  if(z>=8||cam.fp)for(const {o:row,alpha,seen} of fade(sightFixtures,Object.values(s.outdoorFurniture??{}))){
   const ground=reliefHeight(s,row.x,row.y),stamp=[row.item,row.x,row.y,row.z,row.angle,row.variant,ground,wayfarer].join('/');
   let saved=outdoorFurnitureModels.get(row.id);
   if(saved?.stamp!==stamp){
    const prop=outdoorFurnitureView(row);if(!prop)continue;
    const mesh=artMesh();
    if(prop.yardKind)addYardProp(mesh,{...prop,kind:prop.yardKind},ground+(prop.z??0));else addFurnitureModel(mesh,prop,ground);
    if(outdoorFurnitureModels.size>=180)outdoorFurnitureModels.clear();
    outdoorFurnitureModels.set(row.id,saved={stamp,mesh,prop});
   }
   const cleared=paintProp('outdoor:'+row.id,row,null,{model:saved.mesh,bounds:saved.bounds??=renderedBounds(saved.mesh),alpha,seen,types:['furniture']});
   if(!tactical&&seen&&ownFixtureBatch(p,row.state?.batch)){
    const work=Object.assign(new RealmMesh(),{wayfarer:true});
    if(addFixtureWorkshopProgress(work,s,saved.prop,ground,row.state.batch))
     withSightAlpha(alpha*cleared,mesh=>mesh.append(work));
   }
   if(seen&&!hudless)redPart({mesh:saved.mesh},(construction?.props.get(row.id)?.alpha??0)*cleared);
  }
  const looseBody=(mesh,o,h)=>bodyMotion(mesh,o,h,s.time,t/REALM_PLAY_RATE,s.seed,
   (dx,dy)=>o.inside||o.fortWall?0:reliefTravelHeight(s,o.x+dx,o.y+dy,!!o.bridgeUnder)-h,
   model=>{
    const source=new RealmMesh();source.wayfarer=true;source.captureBones={};source.captureLimbs={};
    if(model.animal)addReliefLivestock(source,model,0,t/REALM_PLAY_RATE);
    else addActorModel(source,model,0,t,combatTime,s.seed,true);
    return source;
   });
  for(const {o,alpha,seen} of fade(sightProps,Object.values(s.drops),v=>corpseOnGround(v)&&same(v)&&seenAt(v))){
   if(o.corpse&&o.corpse.shape!=='ooze'){
    const target=alpha<.995?fading:scene,start=target.opacity.length;
    let drawn=false;
    contact(target,o,['corpse'],()=>{drawn=looseBody(target,o,visualHeight(o));},seen);
    if(target===fading)for(let i=start;i<target.opacity.length;i++)target.opacity[i]*=alpha;
    if(drawn)continue;
   }
   paintProp('drop:'+o.id,o,mesh=>o.glassShard&&o.pack?.glass>0?addGlassShards(mesh,o,visualHeight(o)):addWorldProp(mesh,o.corpse?'corpse':'drop',o,visualHeight(o)),{alpha,seen,reach:5,types:[o.corpse?'corpse':'drop']});
  }
  for(const parcel of realmSubclassSupplyView(s,eye))if(same(parcel)&&seenAt(parcel)){if(parcel.kind==='liveOrb'||parcel.kind==='jamPin')addWorldProp(scene,'drop',{...parcel,pack:{[parcel.kind==='jamPin'?'classClothespin':'classVolatileOrb']:1}},visualHeight(parcel,parcel.height));else addSupplyParcelModel(scene,parcel,visualHeight(parcel,parcel.height));}
  for(const o of Object.values(s.ballistae))if(same(o)&&seenAt(o))
   paintProp('ballista:'+o.id,o,mesh=>addWorldProp(mesh,'ballista',{...o,stage:deploymentStage(o,s.time)},visualHeight(o)),{types:['ballista']});
  const industryStation=eye.inside&&s.buildings[eye.inside];
  if(!tactical&&industryStation?.hp>0&&eye.inside===p.inside&&eye.houseRamp==null){
   const floor=houseLevel(eye),base=reliefHeight(s,industryStation.x,industryStation.y);
   const art=Object.assign(new RealmMesh(),{wayfarer:true});
   const fixtures=industryStation.fixtureState||industryStation.type==='smith'?listFurniture(s,industryStation,floor):[];
   const occupied=new Set();
   for(const fixture of fixtures){
    const batch=industryStation.fixtureState?.[fixture.id]?.batch;
    if(!ownFixtureBatch(p,batch))continue;
    occupied.add(fixture.id);
    addFixtureWorkshopProgress(art,s,fixture,base+floor*ROOM_HEIGHT,batch);
   }
   addSmithWorkshopProgress(art,eye,industryStation,base,fixtures,order=>realmFabricationSeconds(s,order),realmCommissionSeconds(s),occupied);
   addWorkshopProgress(art,s,eye,industryStation,base,houseSpec(s,industryStation));
   if(art.values.length)scene.append(art);
  }
  // Use one interpolated transform for a mounted pair. Network smoothing
  // otherwise leaves the horse behind the locally predicted rider.
  const ridden=new Map();
  for(const rider of Object.values(s.players)){
   if(!rider.livestockMount)continue;
   const horse=s.husbandry?.animals?.[rider.livestockMount];
   if(!horse||horse.rider!==rider.role)continue;
   const pose=units.get(rider.id)??rider;
   const mount={...horse,...units.get(horse.id),x:pose.x??rider.x,y:pose.y??rider.y};
   for(const key of ['gait','gaitX','gaitY','gaitMoving','stride'])
    if(pose[key]!=null)mount[key]=pose[key];
   if(pose.gaitMoving&&Math.hypot(pose.gaitX,pose.gaitY)>.1){
    mount.aimX=pose.gaitX;mount.aimY=pose.gaitY;
   }
   ridden.set(horse.id,mount);
  }
  const actors=[];
  for(const item of [...Object.values(s.players),...Object.values(s.people),...Object.values(s.foes),...elementalGolemActors(s),...livestockAnimals(s),...soulSceneActors(s,eye)]){
   if(!soulGhostVisible(eye,item)||!fogShown(cam.mist,item.x,item.y,4))continue;
   const actor=ridden.get(item.id)??{...item,...units.get(item.id)};
   if(actor.id===eye.id||explored(p,actor.x,actor.y)&&inView(actor)&&same(actor)&&realmSneakVisible(s,eye,actor))actors.push(actor);
  }
  const sceneActors=sightActors(sightViewKey(s,eye),t/REALM_PLAY_RATE,actors.filter(o=>o.id!==eye.id),{instant:s.realmSight!==1});
  if(sightOn&&canvas.dataset){
   canvas.dataset.sightActors=String(sceneActors.filter(v=>v.seen).length);
   canvas.dataset.sightFading=String(sceneActors.filter(v=>!v.seen||v.alpha<.995).length);
  }
  const own=actors.find(o=>o.id===eye.id);if(own)sceneActors.push({o:own,alpha:1,seen:true});
  const crowd=sceneActors.length>=28;
  let crowdVertices=0,detailedActors=0;
  souls.layer=3;
  if(z>=9&&sceneActors.some(row=>row.seen&&(row.o.campLeash||row.o.civicLeash)))
   for(const pair of livestockLeashPairs(sceneActors))addReliefLivestockLeash(pair.alpha<.995?fading:scene,pair,o=>visualHeight(o));
  const releases=new Map();
  let sigils=cam.handheld||z<13?0:10;
  for(const event of s.elementalCues??[]){
   if(sigils>0&&(event.mode==='castSignature'||event.mode==='impact')&&Number.isFinite(event.x+event.y+event.at)&&
      combatTime>=event.at&&combatTime<event.at+(event.lifetime||.85)&&same(event)&&visible(event)){
    sigil(scene,event,visualHeight(event),combatTime-event.at);sigils--;
   }
   if(event.mode==='castSignature'&&combatTime>=event.at&&combatTime<event.at+.19)releases.set(event.ownerId,event);
  }
  const arrowReleases=new Map();
  const actorFeet=(o,h,enabled)=>{
   if(!enabled||o.hp<=0||o.ghost||o.dead||o.rescue||o.bed)return null;
   // UI visual time runs at the simulation rate. Step recovery, turns
   // and blending use wall seconds, just like sampleRealmGait.
   const now=t/REALM_PLAY_RATE;
   const surface=o.inside??o.fortWall??null;
   let state=footContacts.get(o.id);
   if(!state||state.realm!==s.seed||now-state.time>.28||now<state.time||Math.hypot(o.x-state.x,o.y-state.y)>.50||
      state.surface!==surface){
    if(footContacts.size>=512)footContacts.delete(footContacts.keys().next().value);
    footContacts.set(o.id,state={realm:s.seed,surface,feet:[null,null]});
   }
   Object.assign(state,{time:now,x:o.x,y:o.y});
   const sample=footSurface(s,o,eye,z,h);
   return sample?{sample,state}:null;
  };
  for(const {o,alpha,seen} of sceneActors){
   if(o.animal){
    const target=alpha<.995?fading:scene,start=target.opacity.length;
    const h=visualHeight(o),footPlacement=actorFeet(o,h,seen&&!tactical);
    contact(target,o,['livestock'],()=>looseBody(target,o,h)||addReliefLivestock(target,footPlacement?{...o,footPlacement}:o,h,t/REALM_PLAY_RATE),seen);
    if(target===fading)for(let i=start;i<target.opacity.length;i++)target.opacity[i]*=alpha;
    continue;
   }
   if(seen&&z>=8&&(!cam.fp||cam.fp.third||o.id!==eye.id)&&channelVisualKind(o))
    addReliefChannel(souls,o,visualHeight(o),t,alpha,cam.mist?.mode==='low'||backend.kind!=='webgl');
   const binding=seen&&(o.elementalVisual??realmElementalChannelVisual(s,o));
   if(binding?.kind==='golem'&&binding.golemId){
    const spot=elementalGolemPoint(binding),form=spot&&elementalGolemProjection(binding,{golemId:binding.golemId,upgrades:binding.upgrades},spot.x,spot.y);
    if(form&&same(form)&&visible(form)){const start=souls.opacity.length;addReliefGolem(souls,form,visualHeight(form),t/REALM_PLAY_RATE);
     for(let i=start;i<souls.opacity.length;i++)souls.opacity[i]*=.56;}
   }
   if(soulSpectral(o)){
    if(!cam.fp||o.id!==eye.id)spectral.push({o,h:visualHeight(o),alpha});
    continue;
   }
   o.sneaking=realmSneaking(s,o);
   if(cam.fp&&(!cam.fp.third||cam.fp.close)&&o.id===eye.id){
    addFirstPersonEquipment(scene,{...o,packPose:realmPackPose(s,o)},cam,actorLens??perspectiveBasis(cam),combatTime,s.time,s.seed);
    continue;
   }
   if(o.dead&&Number.isFinite(o.absorbedAt)&&s.time-o.absorbedAt<3&&same(o)&&visible(o))
    addWorldProp(scene,'corpse',{...o,corpse:{shape:'ooze',color:'#687556',angle:0}},visualHeight(o));
   // A defeated unit with no loot can have no drop. Keep the body
   // while the authority still supplies that visible dead actor.
   if(o.dead&&!o.corpseId&&!o.absorbedAt&&!o.ghost&&!o.bed&&seen&&o.wild!=='ooze'){
    looseBody(scene,{id:'fallen:'+o.id,x:o.x,y:o.y,inside:o.inside,
     corpse:{model:o,wild:o.wild,angle:Math.atan2(o.aimY??0,o.aimX??1),fellAt:s.time}},visualHeight(o));
   }
   if(!o.dead&&!o.bed){
    const mount=ridden.get(o.livestockMount),mounted=!!mount;
    const seat=mount?saddleHeight(mount,seen&&!tactical):0;
    const h=visualHeight(o,mount?seat-.36:0),field=heraldry.actor(o);
    let detail=tactical&&z<30&&o.id!==eye.id?'tactical':actorMeshDetail(cam,o,eye.id,h,actorLens);
    // Keep close subjects, playable characters and creature silhouettes at
    // normal fidelity. In a crowd, mid-distance humanoids keep all gear and
    // animation but skip facial microgeometry and use fewer joint sides.
    const close=sceneActors.length>=51?4.3:6.2,dx=o.x-eye.x,dy=o.y-eye.y;
    if(!tactical&&crowd&&!o.role&&!o.creature&&!o.rescue&&!o.golemId&&z<43&&dx*dx+dy*dy>close*close)detail='crowd';
    if(detail===true)detailedActors++;
    const target=alpha<.995?fading:scene,start=target.opacity.length;
    const elementalRelease=binding?null:releases.get(o.id);
    const archer=o.weapon==='bow'&&(o.presentation?.cue??o.combatCue)?.kind==='ranged';
    const footPlacement=!mounted&&detail!=='tactical'?actorFeet(o,h,seen&&detail!=='crowd'):null;
    const swimPose=realmSwimLift(s,o)>0;
    const shown=seen?(binding||elementalRelease||archer||footPlacement||swimPose?{...o,subclassSwimPose:swimPose,elementalVisual:binding,elementalRelease,footPlacement,
     ...(archer?{arrowReleaseVisual:anchor=>arrowReleases.set(o.id,anchor)}:null)}:o):withoutActorWork(o);
    contact(target,o,[o.rescue?'rescue':o.role?'partner':o.creature?'enemy':'person'],()=>
     o.golemId&&o.classIllusion!=='mirror'?addReliefGolem(target,shown,h,t/REALM_PLAY_RATE,combatTime):looseBody(target,shown,h)||addActorModel(target,o.role?{...shown,...(mount?{mountYaw:Math.atan2(mount.aimY??0,mount.aimX??1)}:null),packPose:realmPackPose(s,o),...(field?{factionColor:field.color}:null)}:field?{...shown,factionColor:field.color}:shown,h,t,combatTime,s.seed,detail),seen);
    crowdVertices+=(target.opacity.length-start)*3;
    if(target===fading)for(let i=start;i<target.opacity.length;i++)target.opacity[i]*=alpha;
    if(!seen)continue;
    if(!hudless&&o.rescue&&z>=8&&o.rescue.state!=='carried'){
     const timer=downedCountdown(o,eye);
     if(timer){if(!o.bridgeUnder)rescueLabels.push({o,h,timer});}
     else{
      const shade=o.rescue.state==='downed'?'#ed8277':'#9ed8b5';
      scene.box(o.x,o.y,h+.82,.074,.074,.21,shade);
      scene.box(o.x,o.y,h+.89,.20,.066,.065,shade);
     }
    }
    if(o.hp>0&&z>=9&&isWildPackAlpha(s,o))for(let i=0;i<4;i++){
     const spin=t*2+i*Math.PI/2;
     scene.box(o.x+Math.cos(spin)*.47,o.y+Math.sin(spin)*.47,h+.67+(1+Math.sin(spin*1.5))*.19,.071,.071,.071,i%2?'#edc47e':'#fff0ad');
    }
    if(o.boatCarry&&boatSpec({kind:o.boatCarry}))drawBoatMesh(target,{kind:o.boatCarry,x:o.x,y:o.y,angle:Math.atan2(o.aimY??0,o.aimX??1)+Math.PI*.5},h+actorVisualHeight(o,s.seed)*1.08+.25);
    const held=corpseOnActor(s,o);
    if(held)addWorldProp(scene,'corpse',corpseCarryPose(held,o),h+.43);
    if(o.hp>0&&!(o.role>=2)&&!o.workCargo&&carriers.has(o.id))scene.box(o.x+(o.aimX??1)*.21,o.y+(o.aimY??0)*.21,h+.39,.30,.23,.22,'#bf965c');
    if(o.wardHP>0)wards.push({o,h});
    if(!hudless&&o.advisor&&o.hp>0&&z>=7)advisors.push({o,h});
    if(!hudless&&cam.captainIds?.has(o.id)&&o.hp>0&&!o.rescue&&!o.ghost)captainLabels.push({o,h,alpha});
    if(!hudless&&(o.id===eye.id||z>25&&(o.role||o.creature)||z>=13&&o.soulVessel))labels.push({o,h});
    if(o.task?.kind==='caravan')addWorldProp(scene,'caravan',{...o,x:o.x+.42,y:o.y+.28},h);
   }
  }
  for(const id of linearModels.keys())if(!s.roadJobs?.[id]||s.roadJobs[id].phase==='complete')linearModels.delete(id);
  for(const job of Object.values(s.roadJobs??{})){
   if(job.phase==='complete')continue;
   for(const tile of job.tiles.slice(job.i,job.i+100)){
    const x=tile.x+(job.project==='wall'?0:.5),y=tile.y+(job.project==='wall'?0:.5);
    if(!visible({x,y}))continue;
    if(tile===job.tiles[job.i]){
     const [a,b]=linearConstructionEndpoints(job,tile);
     const h=a&&b?reliefHeight(s,(a.x+b.x)*.5,(a.y+b.y)*.5):reliefHeight(s,x,y);
     const phase=constructionVisual(job,s.time);
     const stamp=[linearArtStamp(job,tile,phase),job.tier,job.wideStreets,job.fort?.type,job.fort?.side,
       tile.bridgeZ,tile.bridgeLanding,tile.bridgeGrade?.z0,tile.bridgeGrade?.z1,h,landArtStamp(a?.x??x,a?.y??y,3,b?.x??x,b?.y??y),wayfarer].join('/');
     let row=linearModels.get(job.id);
     if(row?.stamp!==stamp){
      const model=new RealmMesh();
      if(!wayfarer||!addFittedLinearSite(model,job,tile,linearStage(phase),{
       height:(u,v)=>reliefHeight(s,u,v),paint:roadPainter(),
       vertical:reliefVertical(s),wall:s.walls?.[job.fort?.id]
      }))addLinearConstructionArt(model,job,tile,h,phase);
      if(!row&&linearModels.size>=120)linearModels.delete(linearModels.keys().next().value);
      row={stamp,model};linearModels.set(job.id,row);
     }
     if(commandSolids)commandSolids.push(row.model);else scene.append(row.model);
    }else addWorldProp(scene,'stakes',{x,y,radius:.43},reliefHeight(s,x,y));
   }
  }
  // World geometry keeps the spray behind nearer bodies and scenery.
  const splashTint=(alpha,bright)=>{
   const t=Math.round(Math.max(0,Math.min(1,alpha))*12)/12;
   return '#'+[bright?102:71,bright?169:139,bright?188:158].map((a,i)=>Math.round(a+([236,252,255][i]-a)*t).toString(16).padStart(2,'0')).join('');
  };
  paintFootSplashes(s,footsteps,visible,cam.mist?.mode==='low'||backend.kind!=='webgl',
   (a,b,alpha)=>{
    const dx=b[0]-a[0],dy=b[1]-a[1],m=.019*alpha/Math.max(.001,Math.hypot(dx,dy)),u=dy*m,v=-dx*m;
    scene.quad([a[0]-u,a[1]-v,a[2]],[b[0]-u,b[1]-v,b[2]],[b[0]+u,b[1]+v,b[2]],[a[0]+u,a[1]+v,a[2]],splashTint(alpha,false));
   },
   ([x,y,z],lift,alpha,size)=>{
    const r=size*(.3+alpha*.7),top=[x,y,z+r*1.7],rim=[[x+r,y,z],[x,y+r,z],[x-r,y,z],[x,y-r,z]],color=splashTint(alpha,true);
    for(let i=0;i<4;i++)scene.tri(rim[i],rim[(i+1)%4],top,color);
   });
  const darkness=effectiveRealmDarkness(realmNightShade(s,combatTime),cam,!!eye.inside,!eye.inside&&Number.isFinite(eye.excavationZ));
  const magicRows=[...(s.elementalCues??[]).slice().reverse(),...(s.elementalEffectRows??realmElementalEffects(s,eye))];
  const channelWeather=visibleChannelAtmospheres(s,eye,units,realmElementalChannelVisual,
   actor=>visible(actor)&&(actor.id===eye.id||realmSneakVisible(s,eye,actor)),
   (x,y)=>chartedWorld(p,x,y)&&fogShown(cam.mist,x,y,2)&&frame.loaded(Math.floor(x),Math.floor(y)),
   t/REALM_PLAY_RATE,cam.handheld||cam.mist?.mode==='low'||backend.kind!=='webgl');
  cam.channelWeather=strongestChannelAtmosphere(channelWeather,eye);
  if(backend.kind!=='webgl')for(const row of channelWeather)row.shadow=true;
  if(channelWeather.length)magicRows.unshift(...channelWeather);
  const lights=realmLights(s,p,eye,cam,units,t,darkness,lightBuildings,magicRows,combatTime);
  for(const q of lights)if(!q.actor&&!q.magic){
   const h=.063+q.power*.025,ink='#'+q.rgb.map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
   scene.box(q.x,q.y,q.z-h*.48,h*.68,h*.68,h,ink,.78);
  }
  if(spectral.length){
   const lens=cam.fp?perspectiveBasis(cam):null;
   const depth=({o,h})=>lens?-perspectiveSpace(cam,o.x,o.y,h+.44,lens).z:(o.x+o.y)*Math.SQRT1_2*Math.sqrt(1-.72*.72)+(h+.44)*.72;
   spectral.sort((a,b)=>depth(a)-depth(b));
   for(const {o,h,alpha} of spectral){
    const start=souls.opacity.length;
    addReliefSoul(souls,o,h,t,lens?-lens.s:Math.SQRT1_2,lens?lens.c:-Math.SQRT1_2);
    for(let i=start;i<souls.opacity.length;i++)souls.opacity[i]*=alpha;
   }
  }
  const missileHeight=(o,spit)=>Number.isFinite(o.arrowHeight)?
   reliefTravelHeight(s,o.x,o.y)+o.arrowHeight-groundHeight(s,o.x,o.y):
   visualHeight(o,o.siegeHeight??(spit?.32:.58));
  const isArrow=o=>!o.siege&&!o.w?.spit&&!o.spit&&(o.w?.line??o.line)==='ranged';
  const shownShots=[];
  for(const shot of s.shots??[]){
   if(!same(shot))continue;
   if(!shot.free){shownShots.push(shot);continue;}
   if(combatTime<shot.born)continue;
   if(shot.flight){
    const at=shot.travel??0,extra=Math.min(shot.left,.30,Math.max(0,(combatTime-shot.born)*shot.speed-at)),d=at+extra;
    shownShots.push({...shot,x:shot.x+shot.vx*extra,y:shot.y+shot.vy*extra,
     arrowHeight:realmProjectileHeight(shot,d),arrowSlope:realmProjectileSlope(shot,d)});
    continue;
   }
   const shown=Math.hypot(shot.x-shot.x0,shot.y-shot.y0)+Math.min(shot.left,shot.speed*.2);
   const d=Math.min((combatTime-shot.born)*shot.speed,shown);
   shownShots.push({...shot,x:shot.x0+shot.vx*d,y:shot.y0+shot.vy*d});
  }
  const traceMissile=f=>{
   if(!same(f)||combatTime<f.born||combatTime>f.t+.055)return null;
   const dx=f.tx-f.x,dy=f.ty-f.y,d=Math.max(.01,Math.hypot(dx,dy));
   const u=Math.max(0,Math.min(1,(combatTime-f.born)/Math.max(.09,f.t-f.born)));
   return {...f,x:f.x+dx*u,y:f.y+dy*u,vx:dx/d,vy:dy/d,
    ...(f.flight?{arrowHeight:realmProjectileHeight(f,d*u),arrowSlope:realmProjectileSlope(f,d*u)}:
     f.siege?{siegeHeight:.16+4*u*(1-u)*(f.arc??.8)}:{})};
  };
  for(const shot of shownShots){
   if(!visible(shot))continue;
   if(addFlyingClassProp(scene,shot,missileHeight(shot),combatTime))continue;
   if(!isArrow(shot)){
    if(z>=13&&!cam.handheld)missile(scene,shot,missileHeight(shot,shot.spit||shot.w?.spit),t);continue;
   }
   const anchor=arrowReleases.get(shot.source),height=missileHeight(shot);
   const age=combatTime-shot.born;
   if(anchor&&age>=0&&age<.13&&shot.w?.ammo==='arrows'){
    const u=age/.13,mix=u*u*(3-2*u),blend=(a,b)=>a+(b-a)*mix;
    const slope=anchor.aim[2]/Math.max(.001,Math.hypot(...anchor.aim.slice(0,2)));
    addFlyingArrow(scene,{...shot,x:blend(anchor.tip[0],shot.x),y:blend(anchor.tip[1],shot.y),
     vx:blend(anchor.aim[0],shot.vx),vy:blend(anchor.aim[1],shot.vy),
     arrowSlope:blend(slope,shot.arrowSlope??0),modelLength:blend(anchor.length,.43)},blend(anchor.tip[2],height));
   }else addFlyingArrow(scene,shot,height);
  }
  for(const f of s.fx??[]){
   if(f.k!=='trace')continue;
   const shot=traceMissile(f);
   if(!shot||!visible(shot))continue;
   if(addFlyingClassProp(scene,shot,missileHeight(shot),combatTime))continue;
   if(isArrow(shot))addFlyingArrow(scene,shot,missileHeight(shot));
   else if(z>=13&&!cam.handheld)missile(scene,shot,missileHeight(shot,shot.spit||shot.w?.spit),t);
  }
  clearance.end();
  const reportClearance=(k,v)=>{if(canvas.dataset[k]!==String(v))canvas.dataset[k]=String(v);};
  reportClearance('cameraCoveredBuildings',fadedBuildings);
  reportClearance('cameraCoveredObjects',fadedObjects);
  reportClearance('cameraRoomDoors',clearDoors);
  reportClearance('cameraInteriorWindow',roomCutRadius.toFixed(3));
  reportClearance('cameraTerrainClear',Math.round((cam.viewCut?.amount??0)*10));
  if(backend.kind==='webgl'&&direct)showSurface(true);
  if(!backend.render(cam,scene,c,darkness,ctx,t,reliefVertical(s),lights,souls,fading,cameraCover,commandSolids)){showSurface(false);return false;}
  canvas.dataset.backend=backend.kind;
  const packedCount=String((scene.packedUsed??0)/12);if(canvas.dataset.packedFaces!==packedCount)canvas.dataset.packedFaces=packedCount;reportClearance('directPacked',Boolean(scene.gpuStream));
  if(canvas.dataset.actorDetailed!==String(detailedActors))canvas.dataset.actorDetailed=String(detailedActors);
  if(canvas.dataset.crowdVertices!==String(crowdVertices))canvas.dataset.crowdVertices=String(crowdVertices);
  if(backend.kind==='webgl'){
   if(direct)ctx.clearRect(0,0,cam.w,cam.h);
   // Screenshot composition stays synchronous with the GPU frame, but
   // ordinary play never copies the framebuffer to the drawing canvas.
   if(!direct||hudless)ctx.drawImage(surface,0,0,cam.w,cam.h);
  }


  drawReliefClaimEdges(ctx,s,p,cam,region,heraldry,frame.loaded);
  drawSky(ctx,s,c,cam,t,!!eye.inside,true,backend.kind==='webgl'||cam.fp?darkness:0);
  if(!cam.fp&&backend.kind!=='webgl'){paintRealmLightMap(ctx,canvas.ownerDocument??globalThis.document,cam,darkness,lights,true);paintRealmSpellHighlights(ctx,cam,lights,true,darkness);}
  ctx.textAlign='center';ctx.font='700 '+Math.min(13,Math.max(10,z*.30))+'px system-ui';
  for(const {sign,h} of entranceLabels){
   const a=reliefProject(cam,sign.x,sign.y,h+sign.z);if(a.behind||cam.fp&&a.forward>9)continue;
   drawEntrancePlaque(ctx,sign,a.x,a.y,z);
  }
  if(!hudless){
   const head=visualHeight(eye,1.05*actorVisualHeight(eye,s.seed)*foundationBodyScale(eye));
   const point=cam.fp?{x:canvas.width*.5,y:canvas.height*.37}:reliefProject(cam,eye.x,eye.y,head);
   if(!point.behind)drawComboDots(ctx,point.x,point.y-Math.max(10,z*.28),point.pixelScale??z,eye,combatTime);
  }
  for(const badge of captainLabels){
   const {o,h,alpha}=badge,head=h+actorVisualHeight(o,s.seed)*foundationBodyScale(o)*(o.sneaking?.73:1)*1.07;
   const a=reliefProject(cam,o.x,o.y,head),gap=cam.commandTopDown?Math.max(10,z*.48):7;
   if(!a.behind&&(!cam.fp||a.forward<=17))drawCaptainChevron(ctx,a.x,a.y-gap,Math.max(4,Math.min(7,z*.25)),alpha,cam.captainIds?.get(o.id));
  }
  for(const {o,h} of labels){
   const v=reliefProject(cam,o.x,o.y,h+(o.creature&&o.tier===3?Math.max(1.85,1.13*actorVisualHeight(o,s.seed)):1.13*actorVisualHeight(o,s.seed)));const text=soulVesselLabel(o)??(o.id===eye.id?'YOU':o.role?(o.name??'Wayfarer'):hostileRankLabel(o));
   if(v.behind||cam.fp&&v.forward>17)continue;
   ctx.strokeStyle='#1a262bcc';ctx.lineWidth=3;ctx.strokeText(text,v.x,v.y);
   ctx.fillStyle=o.creature?'#f0ad97':o.id===eye.id?'#ffe0a9':'#a2dfc3';ctx.fillText(text,v.x,v.y);
  }
  if(cam.fp&&!cam.fp.third)drawFirstPersonChannel(ctx,own,cam.w,cam.h,t);
  if(!hudless&&z>=13)for(const {o,h} of spectral)if(o.id===eye.id){
   const q=reliefProject(cam,o.x,o.y,h+1);if(q.behind)continue;
   const label='YOU · GHOST';
   ctx.strokeStyle='#1a262bcc';ctx.lineWidth=3;ctx.strokeText(label,q.x,q.y);
   ctx.fillStyle=soulHue(o);ctx.fillText(label,q.x,q.y);
  }
  for(const {o,h,timer} of rescueLabels){
   const yaw=Math.atan2(o.aimY??0,o.aimX??o.face??1)+.35;
   const x=o.x+.34*Math.cos(yaw),y=o.y+.34*Math.sin(yaw),height=h+1.13*actorVisualHeight(o,s.seed);
   const q=reliefProject(cam,x,y,height);
   if(q.behind||q.x<0||q.x>cam.w||q.y<0||q.y>cam.h||cam.fp&&q.forward>17)continue;
   // Unlike a model, a screen label has no depth buffer. Do not paint it
   // through solid walls/terrain while using the first-person camera.
   if(cam.fp){
    const dx=x-cam.x,dy=y-cam.y,gap=Math.hypot(dx,dy),steps=Math.ceil(gap/.18);
    let covered=false;
    for(let i=2;i<steps-1;i++){
     const u=i/steps,wx=cam.x+dx*u,wy=cam.y+dy*u;
     if(blocked(s,wx,wy)||reliefHeight(s,wx,wy)>cam.h3+(height-cam.h3)*u){
      covered=true;break;
     }
    }
    if(covered)continue;
   }
   drawDownedCountdown(ctx,q.x,q.y-10,q.pixelScale??z,timer);
  }
  for(const {o,h} of advisors){
   const a=reliefProject(cam,o.x,o.y,h+1.53*actorVisualHeight(o,s.seed));if(a.behind)continue;
   ctx.save();ctx.font='700 '+Math.max(11,Math.min(z*.56,19))+'px system-ui';ctx.strokeStyle='#163334';
   ctx.lineWidth=3;ctx.strokeText('◆',a.x,a.y);ctx.fillStyle='#83e8e6';ctx.fillText('◆',a.x,a.y);ctx.restore();
  }
  if(!eye.inside&&z>=7){
   const pixel=o=>reliefProject(cam,o.x,o.y,reliefHeight(s,o.x,o.y)+.03);
   for(const b of Object.values(s.buildings))if(b.hp>0&&b.marketZone)for(const ring of [b.marketZone.points??[],...(b.marketZone.holes??[])])for(const [i,o] of ring.entries()){
    if(!visible(o)||pixel(o).behind)continue;
    const a=pixel(o),next=ring[(i+1)%ring.length];
    if(visible(next)&&!pixel(next).behind){const q=pixel(next);ctx.strokeStyle='#e9b46b65';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(q.x,q.y);ctx.stroke();}
    if(!b.marketZone.contour||i%4===0)drawMarchPennant(ctx,a.x,a.y,z*.65);
   }
   for(const o of marchBanners(s,units))if(visible(o)){const a=pixel(o);if(a.behind)continue;drawMarchPennant(ctx,a.x,a.y,z);}
  }
  if(!hudless&&selection?.x!=null&&visible(selection)){
   if(selection.sel==='ground'){
    const pts=hexCorners(...terrainHex(selection.x,selection.y),TERRAIN_HEX_RADIUS).map(({x,y})=>reliefProject(cam,x,y,reliefHeight(s,x,y)+.043));
    if(pts.every(q=>!q.behind)){
     ctx.lineWidth=1.6;ctx.strokeStyle='#f6d49b';ctx.beginPath();
     pts.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));ctx.closePath();ctx.stroke();
    }
   }else{
    const q=reliefProject(cam,selection.x,selection.y,visualHeight(selection,.04));
    if(!q.behind)ring(ctx,q,Math.max(6,Math.min(z*.39,(q.pixelScale??z)*.39)),'#f6d49b');
   }
  }
  for(const {o,h} of wards){const q=reliefProject(cam,o.x,o.y,h+.52);if(!q.behind)ring(ctx,q,Math.max(5,z*.46),'#b5a5fcb8');}
  const drawMissile=(o,vx=0,vy=0,magic=false,spit=o.w?.spit??o.spit)=>{
   if(!visible(o)||z>=13&&!cam.handheld)return;
   const h=missileHeight(o,spit),q=reliefProject(cam,o.x,o.y,h);if(q.behind)return;
   const slime=spit==='blue'?'#76ceff':spit==='orange'?'#ff9d48':null,ink=magic?spellProjectileInk(o.w?.spellVisual??o.spellVisual):null;
   if(vx||vy){
    const size=slime?.34:magic?.65:.43,tail=reliefProject(cam,o.x-vx*size,o.y-vy*size,h-(o.arrowSlope??0)*size);
    if(!tail.behind){ctx.strokeStyle=slime??ink?.[0]??'#f5db9d';ctx.lineWidth=Math.max(1.4,z*((magic||slime)?.085:.046));
    ctx.beginPath();ctx.moveTo(tail.x,tail.y);ctx.lineTo(q.x,q.y);ctx.stroke();}
   }
   ctx.fillStyle=slime??ink?.[1]??(o.siege?'#d4c8a7':'#eddfa3');ctx.beginPath();ctx.arc(q.x,q.y,Math.max(1.5,z*(o.siege?.090:slime?.112:magic?.09:.035)),0,Math.PI*2);ctx.fill();
  };
  for(const shot of shownShots){
   if(!isArrow(shot))drawMissile(shot,shot.free?shot.vx:0,shot.free?shot.vy:0,shot.w?.line==='magic');
  }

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
 if(!localAirChannel&&(z>=9||cam.fp)){const ambient=elementalAmbientAirRow(eye);if(ambient)magicRows.push(ambient);}
  drawElementalEffects(ctx,magicRows,(x,y,h,row)=>reliefProject(cam,x,y,Number.isFinite(row?.z)?row.z:visualHeight({...row,x,y},h)),s.time,
   {filter:row=>same(row)&&((row.mode==='castSignature'||row.mode==='elementGather')&&row.ownerId===eye.id?inView(row)&&chartedWorld(p,row.x,row.y):visible(row)),clockScale:REALM_PLAY_RATE,motionTime:t/REALM_PLAY_RATE,low:cam.handheld||cam.mist?.mode==='low'||backend.software===true||backend.kind!=='webgl'||z<13,pixelCap:{w:cam.w,h:cam.h},
    pointVisible:(x,y,row)=>chartedWorld(p,x,y)&&fogShown(cam.mist,x,y,2)&&((row.mode==='castSignature'||row.mode==='elementGather')&&row.ownerId===eye.id||frame.loaded(Math.floor(x),Math.floor(y))),
    sourceVisible:o=>same(o)&&inView(o)&&chartedWorld(p,o.x,o.y)&&(s.realmSight!==1||realmCanSee(s,eye,o))});
  let castBudget=z>=8?12:0;
  for(const f of s.fx){
   if(f.k==='treeFall')continue; // Audio-only, never a combat ring.
   if(f.k==='abilityVisual'){
    if(castBudget>0&&impactSpace(f,eye)&&(!f.ghostRole||f.ghostRole===p.role||p.role===2)&&same(f)&&visible(f)){
     const anchor=visualHeight(f,.04),room=f.inside?s.buildings[f.inside]:null;
     if(drawAbilityFx(ctx,f,combatTime,(x,y,h)=>reliefProject(cam,x,y,anchor+h),
       (x,y)=>(!room||inRoom(room,x,y))&&fogShown(cam.mist,x,y,2)&&explored(p,x,y)&&frame.loaded(Math.floor(x),Math.floor(y)),{low:cam.mist?.mode==='low'||z<17,scale:z}))castBudget--;
    }
    continue;
   }
   if(f.k==='trace'){
    const shot=isArrow(f)?null:traceMissile(f);
    if(shot)drawMissile(shot,shot.vx,shot.vy,shot.line==='magic');
    continue;
   }
   if(f.k==='rally'||f.k==='townAlarm'||f.k==='watchMuster'||f.k==='townBell'){
    const age=(combatTime-f.t)/.68;
    if(!hudless&&age>=0&&age<1&&impactSpace(f,eye)&&same(f)&&visible(f)){
     const q=reliefProject(cam,f.x,f.y,visualHeight(f,1.28));
     if(!q.behind)drawRallyCall(ctx,q.x,q.y,q.pixelScale??z,age,f.contact);
    }
    continue;
   }
   if(f.contact==='backstab'&&s.realmSight===1&&!realmCanSee(s,eye,{...f,x:f.tx,y:f.ty}))continue;
   if(!same(f)||!visible({x:f.tx,y:f.ty})||combatTime<f.t||combatTime-f.t>.43)continue;
   if(f.damageRing){
    const age=(combatTime-f.t)/.30;
    if(age>=0&&age<1){
     const at={...f,x:f.tx,y:f.ty},ground=reliefProject(cam,at.x,at.y,visualHeight(at,.055));
     if(!ground.behind){
      ctx.globalAlpha=(1-age)*.84;
      ring(ctx,ground,Math.max(2,(ground.pixelScale??z)*(.075+age*.46)),comboRingHue[f.damageRing]);
      ctx.globalAlpha=1;
     }
    }
    continue;
   }
   const q=reliefProject(cam,f.tx,f.ty,visualHeight({...f,x:f.tx,y:f.ty},.6));
   if(q.behind)continue;
   const age=Math.max(0,(combatTime-f.t)/.43),size=Math.min(38,Math.max(4,(q.pixelScale??z)*.46));
   const hue=f.k==='heal'?'#9ef4bf':f.k==='ward'?'#b5a5ff':f.k==='burst'?'#ffab65':
    f.contact==='backstab'?'#ffb3c3':f.contact==='guard'?'#d2ebff':f.material==='foliage'?'#a8cd78':f.material==='water'?'#9bd3ef':f.contact==='door'?'#d1a36f':'#ffe2a6';
   ctx.globalAlpha=(1-age)*.78;
   ring(ctx,q,3+age*size,hue);
   if(f.contact&&size>6){
    const n=f.k==='burst'||f.contact==='backstab'?8:5,spin=(f.impactId??0)*2.39996;
    ctx.strokeStyle=hue;ctx.lineWidth=f.k==='burst'?2.3:1.55;ctx.beginPath();
    for(let i=0;i<n;i++){
     const a=spin+i*Math.PI*2/n,dx=Math.cos(a),dy=Math.sin(a),r=size*(.21+age)*(.68+(i%3)*.14);
     ctx.moveTo(q.x+dx*r,q.y+dy*r*.64-age*size*.36);
     ctx.lineTo(q.x+dx*(r+size*.23*(1-age)),q.y+dy*(r+size*.23*(1-age))*.64-age*size*.36);
    }
    ctx.stroke();
   }
   ctx.globalAlpha=1;
  }
  if(!hudless)drawSubclassScoutRows(ctx,Array.isArray(s.subclassScoutRows)?s.subclassScoutRows:realmSubclassScoutView(s,eye),(x,y)=>reliefProject(cam,x,y,reliefHeight(s,x,y)+.03),cam,eye);
  return true;
 }
}
