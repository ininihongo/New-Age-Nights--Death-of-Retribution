// Pure, lazy geology for a hex column. Call at its world-space center; none
// of the implicit layers needs storing, and no chunk-local random state is used.
const voxelGeoClamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
const voxelGeoFinite=(n,fallback=0)=>Number.isFinite(n)?n:fallback;
const voxelGeoMix=(a,b,t)=>a+(b-a)*t;
const voxelGeoSmooth=t=>t*t*t*(t*(t*6-15)+10);
const voxelGeoStrataDepths=Object.freeze([[0,0],[6,5],[14,35],[20,70],[25,150],[30,300],[32,410]].map(Object.freeze));
export const STRATA_MAX_LAYER=32;

// Geologic rather than physical depth: the playable layers compress 410 km
// into 32 excavatable slices without making the first shovel of soil a km.
export function voxelDepthKm(layer){
 layer=voxelGeoClamp(voxelGeoFinite(layer),0,STRATA_MAX_LAYER);
 for(let i=1;i<voxelGeoStrataDepths.length;i++){
  const [before,a]=voxelGeoStrataDepths[i-1],[after,b]=voxelGeoStrataDepths[i];
  if(layer<=after)return voxelGeoMix(a,b,(layer-before)/(after-before));
 }
 return 410;
}

function voxelGeoLattice(seed,x,y,z,salt){
 let n=(Number(seed)|0)^salt^Math.imul(x,0x85ebca6b)^Math.imul(y,0xc2b2ae35)^Math.imul(z,0x27d4eb2f);
 n=Math.imul(n^(n>>>16),0x7feb352d);
 n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>0)/4294967296;
}
function voxelGeoField(seed,x,y,z,salt){
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
 const u=voxelGeoSmooth(x-i),v=voxelGeoSmooth(y-j),w=voxelGeoSmooth(z-k);
 const lower=voxelGeoMix(voxelGeoMix(voxelGeoLattice(seed,i,j,k,salt),voxelGeoLattice(seed,i+1,j,k,salt),u),
   voxelGeoMix(voxelGeoLattice(seed,i,j+1,k,salt),voxelGeoLattice(seed,i+1,j+1,k,salt),u),v);
 const voxelGeoUpper=voxelGeoMix(voxelGeoMix(voxelGeoLattice(seed,i,j,k+1,salt),voxelGeoLattice(seed,i+1,j,k+1,salt),u),
   voxelGeoMix(voxelGeoLattice(seed,i,j+1,k+1,salt),voxelGeoLattice(seed,i+1,j+1,k+1,salt),u),v);
 return voxelGeoMix(lower,voxelGeoUpper,w);
}

export const GEOLOGY_GOODS=Object.freeze({
 quartz:['Quartz',10],feldspar:['Feldspar',5],calcite:['Calcite',5],coal:['Coal',6],
 goldOre:['Gold ore',26],silverOre:['Silver ore',17],copperOre:['Copper ore',9],zincOre:['Zinc ore',8],
 granite:['Granite',5],basalt:['Basalt',5],gabbro:['Gabbro',6],mica:['Mica',8],
 amphibole:['Amphibole',7],pyroxene:['Pyroxene',9],peridotite:['Peridotite',10],
 olivine:['Olivine',13],garnet:['Garnet',20],diamond:['Uncut diamond',95]
});
const voxelGeoRecord=(type,mineral,drop,ink)=>Object.freeze({type,mineral,drop,ink});
export const BASIC_VOXELS=Object.freeze({
 water:voxelGeoRecord('water',null,'water','#317db0'),
 dirt:voxelGeoRecord('dirt',null,'dirt','#816249'),
 stone:voxelGeoRecord('stone',null,'stone','#787b80'),
 snow:voxelGeoRecord('snow',null,'snow','#e0e8ee'),
 packedSnow:voxelGeoRecord('packedSnow',null,'snow','#ffffff'),
 ice:voxelGeoRecord('ice',null,'ice','#9fcbda'),
 air:voxelGeoRecord('air',null,null,'#000000'),
 sand:voxelGeoRecord('dirt',null,'sand','#b59c73')
});
const voxelGeoMinerals={
 clay:voxelGeoRecord('mineral','clay','clay','#a77563'),
 coal:voxelGeoRecord('mineral','coal','coal','#403d40'),
 quartz:voxelGeoRecord('mineral','quartz','quartz','#d7c7c5'),
 feldspar:voxelGeoRecord('mineral','feldspar','feldspar','#b68972'),
 calcite:voxelGeoRecord('mineral','calcite','calcite','#d3c3a3'),
 iron:voxelGeoRecord('mineral','iron','ore','#9c5747'),
 copper:voxelGeoRecord('mineral','copper','copperOre','#559977'),
 zinc:voxelGeoRecord('mineral','zinc','zincOre','#575c67'),
 silver:voxelGeoRecord('mineral','silver','silverOre','#aeb8c0'),
 gold:voxelGeoRecord('mineral','gold','goldOre','#d7af55'),
 granite:voxelGeoRecord('stone','granite','stone','#9c8984'),
 basalt:voxelGeoRecord('stone','basalt','stone','#525862'),
 gabbro:voxelGeoRecord('stone','gabbro','stone','#4a5555'),
 graniteRich:voxelGeoRecord('mineral','granite','granite','#ac9791'),
 basaltRich:voxelGeoRecord('mineral','basalt','basalt','#667283'),
 gabbroRich:voxelGeoRecord('mineral','gabbro','gabbro','#61705d'),
 mica:voxelGeoRecord('mineral','mica','mica','#858fa2'),
 amphibole:voxelGeoRecord('mineral','amphibole','amphibole','#4e625a'),
 pyroxene:voxelGeoRecord('mineral','pyroxene','pyroxene','#637268'),
 peridotite:voxelGeoRecord('stone','peridotite','stone','#43564a'),
 peridotiteRich:voxelGeoRecord('mineral','peridotite','peridotite','#62795c'),
 olivine:voxelGeoRecord('mineral','olivine','olivine','#7c8a39'),
 garnet:voxelGeoRecord('mineral','garnet','garnet','#883f51'),
 diamond:voxelGeoRecord('mineral','diamond','diamond','#badce4')
};
export const GEOLOGY_VOXELS=Object.freeze(voxelGeoMinerals);
const voxelGeoUpper=['clay','calcite','feldspar','quartz','coal','iron','iron','copper','copper','zinc'];
const voxelGeoDeepContinental=['graniteRich','graniteRich','feldspar','quartz','mica','amphibole','pyroxene'];
const voxelGeoDeepOceanic=['basaltRich','basaltRich','gabbroRich','gabbroRich','feldspar','amphibole','pyroxene','mica','quartz'];
const voxelGeoMantle=['peridotiteRich','olivine','olivine','olivine','pyroxene','pyroxene','garnet'];
const voxelGeoOneOf=(values,n)=>values[Math.min(values.length-1,Math.floor(n*values.length))];

// Large coherent strata choose a matrix. Elongated warped 3-D pockets add
// actual ore. All depth windows are measured from the original local surface.
export function terrainVoxel(seed,x,y,depthLayers=0,{oceanic=false,bedrock=false,cover=null}={}){
 const layer=voxelGeoClamp(voxelGeoFinite(depthLayers),0,STRATA_MAX_LAYER);
 x=voxelGeoFinite(x);y=voxelGeoFinite(y);
 if(layer===0){
  if(cover==='sand')return BASIC_VOXELS.sand;
  if(cover==='snow'||cover==='ice')return BASIC_VOXELS[cover];
  if(!bedrock)return BASIC_VOXELS.dirt;
  // Exposed peaks and cliffs can reveal a seam without spawning a prop.
  // Nearby underground layers continue through the same three-dimensional vein field.
  const cap=terrainVoxel(seed,x,y,.10,{bedrock:true,oceanic});
  return cap.type==='mineral'?cap:BASIC_VOXELS.stone;
 }
 const depth=voxelDepthKm(layer);
 const warp=voxelGeoField(seed,x*.028,y*.028,0,4099);
 const moho=35+(oceanic?13:35)*warp;
 const matrix=depth>=moho?voxelGeoMinerals.peridotite:depth<5?BASIC_VOXELS.stone:
  oceanic?(warp>.47?voxelGeoMinerals.basalt:voxelGeoMinerals.gabbro):voxelGeoMinerals.granite;
 const a=x*.17+(warp-.5)*2.5,b=y*.22-(warp-.5)*1.5,c=layer*.36;
 const vein=voxelGeoField(seed,a,b,c,7907)*.74+voxelGeoField(seed,a*.54,b*.54,c*.5,4679)*.26;
 if(depth>=150&&depth<=300&&depth>=moho&&vein>.68&&voxelGeoField(seed,a*.47,b*.47,c*.55,6679)>.85)
   return voxelGeoMinerals.diamond;
 const soilThickness=bedrock?0:1.25+warp*2.65;
 if(depth<5){
  if(vein>(layer<=soilThickness?.69:.635)){
   const pick=voxelGeoField(seed,a*.65,b*.65,c*.7,1873);
   // A second independent field gives real precious-metal rarity, instead
   // of falling off the far tail of the same coherent material noise.
   const noble=voxelGeoField(seed,a*.71-14,b*.59+6,c*.82,3097);
   if(layer>soilThickness+.5&&noble>.91)return voxelGeoMinerals.gold;
   if(layer>soilThickness+.5&&noble>.83)return voxelGeoMinerals.silver;
   return voxelGeoMinerals[voxelGeoOneOf(voxelGeoUpper,voxelGeoClamp((pick-.20)/.60))];
  }
  return layer<=soilThickness?BASIC_VOXELS.dirt:matrix;
 }
 if(vein<.665)return matrix;
 const pocket=voxelGeoField(seed,a*.66,b*.71,c*.84,1873),choice=voxelGeoClamp((pocket-.20)/.60);
 return voxelGeoMinerals[voxelGeoOneOf(depth>=moho?voxelGeoMantle:oceanic?voxelGeoDeepOceanic:voxelGeoDeepContinental,choice)];
}

// Aggregated material mechanics. Cohesion and shear/yield are normalized
// gameplay coefficients, viscosity is relative to mild-temperature water.
// Temperature and moisture are inputs, not permanent properties of a voxel.
// phaseTarget reports a permitted transition; the caller conserves volume
// and controls timing before exchanging snow/ice/water in the material ledger.
export function voxelProperties(type,{temperature=15,moisture=0,stress=0,packing=0,depth=0,mineral=null}={}){
 const t=voxelGeoClamp(voxelGeoFinite(temperature,15),-90,125),m=voxelGeoClamp(voxelGeoFinite(moisture)),s=voxelGeoClamp(voxelGeoFinite(stress)),p=voxelGeoClamp(voxelGeoFinite(packing));
 const buried=voxelGeoClamp(voxelGeoFinite(depth)/12),frost=voxelGeoClamp(-t/12);
 let cohesion=0,viscosity=0,yieldStress=0,erodibility=0,phase='solid',phaseTarget=null;
 switch(type){
 case 'air':
  viscosity=.016*Math.pow((t+273.15)/293.15,.7);phase='gas';break;
 case 'water':
  cohesion=voxelGeoClamp(.065-t*.001+m*.013-s*.017,.015,.20);
  viscosity=voxelGeoClamp(Math.exp((15-t)*.025),.25,3);
  phase='liquid';if(t<=-1)phaseTarget='ice';break;
 case 'snow':
  cohesion=.11+.42*p+.20*m+.11*frost-.18*s;
  viscosity=2.8+3.8*p+2.8*m+2*frost;
  yieldStress=.17+.28*p+.10*frost-.10*s;
  erodibility=.78-.36*p-.15*frost;
  if(t>=1.25)phaseTarget='water';
  else if(t<=-2&&m>.62&&p>.48)phaseTarget='ice';
  break;
 case 'packedSnow':
  cohesion=.56+.13*p+.12*m+.12*frost-.24*s;
  viscosity=26+22*p+9*m+18*frost;
  yieldStress=.41+.17*p+.14*frost-.16*s;
  erodibility=.27-.09*p-.06*frost;
  if(t>=1.25)phaseTarget='water';
  break;
 case 'ice':
  cohesion=.70+.22*frost+.07*p-.50*s;
  viscosity=160+340*frost+80*p;
  yieldStress=.68+.21*frost-.43*s;
  erodibility=.07-.04*frost;
  if(t>=2)phaseTarget='water';break;
 case 'road':
  // Compacting the surface binds aggregates without turning them into rock.
  cohesion=.64+.19*p-.27*m*m+.11*frost-.23*s;
  viscosity=28+12*p+15*frost-6*m*m;
  yieldStress=.48+.22*p+.15*frost-.20*m*m-.23*s;
  erodibility=.15+.18*m-.11*p-.08*frost+.10*s;break;
 case 'dirt':
  // A little water helps soil stick. Saturated soil lubricates and slumps.
  cohesion=.30+.25*Math.sin(m*Math.PI)-.19*m*m+.28*p+.12*buried+.25*frost-.29*s;
  viscosity=11+7*p+10*frost+3*Math.sin(m*Math.PI)-6*m*m;
  yieldStress=.23+.26*p+.15*buried+.20*frost-.22*m*m-.25*s;
  erodibility=.38+.44*m-.28*p-.30*frost+.18*s;break;
 case 'mineral':
  if(mineral==='clay'){
   cohesion=.46+.21*Math.sin(m*Math.PI)-.17*m*m+.18*p+.18*frost-.21*s;
   viscosity=16+10*p+12*frost+18*Math.sin(m*Math.PI)-7*m*m;
   yieldStress=.30+.19*p+.14*frost-.17*m*m-.14*s;
   erodibility=.29+.27*m-.22*p-.23*frost;break;
  }
  if(mineral==='coal'){
   cohesion=.67+.12*buried+.06*p-.31*s;
   viscosity=70+50*buried;yieldStress=.53+.14*buried-.26*s;
   erodibility=.19+.08*m+.12*s;break;
  }
  // Other minerals fracture with their enclosing rock, not as flowing dust.
 case 'stone':
  cohesion=.94+.055*buried+.035*p-.57*s;
  viscosity=520+360*buried+120*frost;
  yieldStress=.94+.055*buried-.58*s;
  erodibility=.022+.07*s+.02*m;break;
 default:return voxelProperties('air',{temperature:t});
 }
 return {cohesion:voxelGeoClamp(cohesion),viscosity:Math.max(.001,viscosity),yieldStress:voxelGeoClamp(yieldStress),phase,phaseTarget,erodibility:voxelGeoClamp(erodibility)};
}
