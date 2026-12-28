import {RealmMesh} from './render3d.mjs';
import * as models from './assets3d.mjs';
import {FURNITURE_ITEMS} from './architecture.mjs';
import {BUILD,COMMODITIES,display} from './rules.mjs';
import {GEAR_PARTS,GEAR_RUNES} from './gear.mjs';
import {WILD_BEASTS,OOZE_PROFILES} from './wildlife.mjs';
import {LIVESTOCK} from './husbandry.mjs';
import {addReliefLivestock} from './husbandry-art.mjs';

const names=new Set([...COMMODITIES,'sack','bag','backpack']);
const escapeValue=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export function previewAttributes(token,name){
 return ' data-object-preview="'+escapeValue(token)+'" data-object-name="'+escapeValue(name)+'"';
}
export function previewButton(token,name){
 return '<button type="button" class="object-preview-pick" aria-label="Preview '+escapeValue(name)+'"'+previewAttributes(token,name)+'><strong>'+escapeValue(name)+'</strong></button>';
}
const walls=new Set(['woodWall','stoneWall','fort-stair','fort-tower','fort-gate','fort-woodGate','fort-stoneGate','fort-doubleGate','fort-gateDouble','fort-gatehouse']);
const ores={
 stone:'#87908d',ore:'#626575',crystal:'#a570de',quartz:'#e1e0dd',feldspar:'#d28b83',calcite:'#dfc579',coal:'#37383a',goldOre:'#dcb34e',
 silverOre:'#b4c9ce',copperOre:'#bf7447',zincOre:'#839c9b',granite:'#917e7e',basalt:'#57555d',gabbro:'#6a7276',mica:'#b3a180',
 amphibole:'#566952',pyroxene:'#616955',peridotite:'#627d52',olivine:'#989a4a',garnet:'#b05057',diamond:'#bfeaf0',snow:'#e0ebee',ice:'#779daf',
 dirt:'#8f653d',wetDirt:'#594636',sand:'#d6bf81',clay:'#b8755b',ash:'#898784',charcoal:'#444048',
};
const palettes={
 blackberry:'#433858',salmonberry:'#e9826e',huckleberry:'#635d99',serviceberry:'#8c576d',gold:'#d9a14b',grain:'#d4aa5a',seed:'#946b3a',
 fernFrond:'#508143',moss:'#65884a',wildflower:'#d6a05a',leafLitter:'#a37b43',sedgeReed:'#a3a95d',wildGreens:'#499154',woodSorrel:'#76a84c',forestMushroom:'#c4916e',
 fiber:'#b6aa6b',cloth:'#ddd1ad',canvas:'#bea67c',dyedCloth:'#965362',fullcloth:'#677f98',leather:'#995934',hide:'#b98458',strap:'#7b4734',
 wraps:'#d7caa7',rag:'#c8b992',bandageCloth:'#c6bdad',bandageWrap:'#e6dfd1',meat:'#aa514a',bread:'#be793d',driedFruit:'#8c6350',dough:'#dfc89a',
};
const family={
 fernFrond:'leaf',moss:'leaf',wildflower:'leaf',leafLitter:'leaf',sedgeReed:'strands',wildGreens:'leaf',woodSorrel:'leaf',forestMushroom:'berries',
 gold:'coins',grain:'seeds',seed:'seeds',fiber:'strands',yarn:'strands',thread:'strands',string:'strands',
 cloth:'fabric',canvas:'fabric',dyedCloth:'fabric',fullcloth:'fabric',leather:'hide',hide:'hide',strap:'straps',rag:'fabric',
 bandageCloth:'fabric',bandageWrap:'fabric',wrap:'fabric',lining:'fabric',binding:'straps',
 shears:"shears",picks:'lockpick',lockpick:'lockpick',horseshoes:'horseshoes',ironFittings:'fittings',buckles:'fittings',guard:'fittings',latch:'fittings',
 knuckles:'fittings',mail:'mail',ironBloom:'stone',ironBar:'ingots',brick:'bricks',blade:'blade',axeHead:'axeHead',pickHead:'pickHead',shovelHead:'shovelHead',
 timber:'logs',wood:'logs',bark:'planks',plank:'planks',stave:'planks',haft:'staff',limb:'staff',stock:'planks',frame:'frame',windlass:'windlass',
 arrows:'arrows',bolts:'arrows',barrel:'barrel',wheel:'wheel',pot:'pot',bottle:'bottle',glass:'glass',water:'water',emptyBucket:'bucket',tannin:'dye',dye:'dye',
 flour:'sack',meal:'sack',driedFruit:'sack',bread:'loaf',dough:'loaf',stew:'pot',meat:'meat',leaves:'leaf',focus:'jewel',greaterFocus:'jewel',
 blackberry:'berries',salmonberry:'berries',huckleberry:'berries',serviceberry:'berries',
};
const bandageType=/bandage|wrapp|rag/i;
const jade=['#da7664','#84a8ad','#aacbd0','#eab56e','#a68dbe'];

function prism(m,x,y,z,rx,ry,height,ink,n=7,tip=1,turn=0){
 const a=[],b=[];
 for(let j=0;j<n;j++){
  const t=turn+j*Math.PI*2/n,dx=Math.cos(t)*rx,dy=Math.sin(t)*ry;
  a.push([x+dx,y+dy,z]);b.push([x+dx*tip,y+dy*tip,z+height]);
 }
 for(let i=0;i<n;i++)m.quad(a[i],a[(i+1)%n],b[(i+1)%n],b[i],ink);
 for(let i=1;i+1<n;i++)m.tri(b[0],b[i],b[i+1],ink);
}
function crystal(m,x,y,z,rx,ry,height,ink){
 prism(m,x,y,z,rx,ry,height*.58,ink,5,.75,.35);
 prism(m,x,y,z+height*.58,rx*.75,ry*.75,height*.42,ink,5,.03,.35);
}
function ring(m,x,y,z,outer,inner,thick,ink,vertical=false,n=14,start=0,sweep=Math.PI*2){
 const p=(r,d,t)=>vertical?[x+Math.cos(t)*r,y+d,z+Math.sin(t)*r]:[x+Math.cos(t)*r,y+Math.sin(t)*r,z+d];
 for(let i=0;i<n;i++){
  const a=start+i*sweep/n,b=start+(i+1)*sweep/n;
  m.quad(p(outer,0,a),p(outer,0,b),p(outer,thick,b),p(outer,thick,a),ink);
  m.quad(p(outer,thick,a),p(outer,thick,b),p(inner,thick,b),p(inner,thick,a),ink);
  m.quad(p(inner,thick,a),p(inner,thick,b),p(inner,0,b),p(inner,0,a),ink);
 }
}
function smallObject(m,id,section){
 const kind=section==='rune'?'rune':id.startsWith('scroll')?'scroll':ores[id]?'stone':family[id]??(bandageType.test(id)?'fabric':null);
 const ink=palettes[id]??'#be9662',box=(...p)=>m.box(...p);
 if(kind==='stone'){
  const tone=ores[id]??'#6a7376';
  crystal(m,-.14,0,0,.25,.18,.35,tone);crystal(m,.16,.11,.02,.19,.12,.21,tone);
  if(id==='crystal'||id==='diamond'||id==='ore'||id.endsWith('Ore'))crystal(m,0,-.14,.06,.12,.08,.32,id==='ore'?'#b1895f':tone);
 }else if(kind==='logs'||kind==='planks'){
  for(let i=0;i<3;i++){
   const x=(i-1)*.21,z=i===1?.12:0;
   box(x,0,z,.17,.86,.17,kind==='logs'?'#775034':'#b68551',i*.05);
   box(x,-.419,z+.015,.126,.024,.124,kind==='logs'?'#bc9764':'#d2a573',i*.05);
   box(x,.419,z+.015,.126,.020,.124,'#b7895b',i*.05);
  }
 }else if(kind==='strands'){
  for(let i=-4;i<=4;i++)box(i*.041,i*.007,.015+((i+4)%3)*.023,.024,.67+(i%2)*.04,.021,ink,i*.08);
  box(0,0,.06,.39,.075,.045,'#775336',.06);
 }else if(kind==='seeds'||kind==='coins'||kind==='berries'){
  for(let i=0;i<(kind==='coins'?8:6);i++){
   const a=i*2.399,x=Math.cos(a)*(i<2?.04:.23),y=Math.sin(a)*(i<2?.05:.16),r=kind==='coins'?.105:kind==='berries'?.091:.069;
   prism(m,x,y,i===0?.043:0,r,r*.87,kind==='berries'?.14:kind==='seeds'?.08:.045,ink,8,kind==='coins'?1:.72,a);
   if(kind==='berries')box(x,y,.115,.055,.03,.021,'#78814e',a);
   if(kind==='coins')box(x,y,.047,.042,.042,.008,'#f2cc77',a);
  }
 }else if(kind==='fabric'||kind==='hide'||kind==='straps'){
  const width=kind==='straps'?.23:.59;
  for(let i=0;i<3;i++)box(i*.016,0,.035*i,width-i*.022,.67-i*.055,.046,ink,i*.045);
  if(kind==='fabric')for(const x of [-.24,.24])box(x,0,.133,.034,.61,.018,'#ede1bf',.08);
  if(kind==='hide')prism(m,0,-.12,.10,.29,.26,.051,ink,9,.93,.48);
 }else if(kind==='loaf'||kind==='meat'){
  prism(m,0,0,0,.37,.23,.19,ink,10,.8,.15);
  for(let i=-1;i<=1;i++)box(i*.15,0,.162,.023,.25,.026,kind==='meat'?'#dd9b8c':'#ead5ac',.38);
 }else if(kind==='pot'||kind==='water'||kind==='dye'||kind==='bottle'||kind==='barrel'){
  const tone=kind==='water'?'#8b7356':kind==='bottle'?'#617b6b':kind==='dye'?'#825988':kind==='barrel'?'#8a6244':'#a6644d';
  const vessel=kind==='bottle';
  prism(m,0,0,0,vessel?.20:.28,vessel?.20:.28,vessel?.44:.31,tone,10,1.12);
  if(vessel||kind==='dye'){
   prism(m,0,0,.32,.13,.13,.25,tone,9,.81);prism(m,0,0,.54,.117,.117,.08,'#ae845d',8);
  }else{
   ring(m,0,0,.30,.326,.262,.053,kind==='barrel'?'#585852':'#ae815f');
   if(kind==='water'||id==='stew')prism(m,0,0,.302,.261,.261,.008,kind==='water'?'#75aeca':'#bd985c',14);
   if(kind==='barrel'){ring(m,0,0,.06,.30,.27,.055,'#5e5a51');prism(m,0,0,.321,.28,.28,.018,'#a17b52',12);}
  }
 }else if(kind==='shears'){
  for(const side of [-1,1]){
   ring(m,side*.14,-.26,0,.11,.068,.045,'#7e5c40',false,12);
   box(side*.07,-.12,.027,.055,.28,.055,'#777675',side*.36);
   m.tri([side*.055,-.04,.076],[side*.235,.385,.065],[side*.173,.369,.04],'#aaaeb1');
   m.tri([side*.055,-.04,.075],[side*.173,.369,.049],[side*.082,-.015,.034],'#d4d2cd');
  }
  prism(m,0,-.035,.07,.035,.034,.018,'#be9a60',9);
 }else if(kind==='wheel'||kind==='windlass'||kind==='horseshoes'||kind==='lockpick'){
  const shoe=kind==='horseshoes',lock=kind==='lockpick';
  if(lock){box(0,0,.07,.71,.044,.047,'#a2b4b7',.33);box(.34,.135,.07,.051,.16,.044,'#9aaeb0',-.32);box(-.32,-.11,.054,.22,.071,.062,'#906c4d',.32);}
  else if(shoe){for(const x of [-.21,.21])ring(m,x,0,0,.182,.112,.061,'#768081',false,13,.95,4.44);}
  else{
   ring(m,0,0,.40,.398,.34,.095,'#906442',true);
   for(let i=0;i<4;i++){
    const a=i*Math.PI/4,p=[Math.cos(a)*.31,Math.sin(a)*.31];
    m.quad([-p[0],0,.40-p[1]],[p[0],0,.40+p[1]],[p[0],.082,.45+p[1]],[-p[0],.082,.45-p[1]],'#ad7b4c');
   }
   box(0,.025,.34,.16,.22,.17,'#675139');
  }
 }else if(kind==='rune'||kind==='jewel'){
  const tone=kind==='rune'?jade[Object.keys(GEAR_RUNES).indexOf(id)]??jade[0]:'#8fcabe';
  crystal(m,0,0,0,.34,.27,.51,kind==='rune'?'#697784':tone);
  box(0,0,.28,.21,.055,.022,tone,.63);box(0,0,.29,.21,.055,.022,tone,-.63);
 }else if(['blade','axeHead','shovelHead','pickHead','staff','arrows','fittings','mail','frame','ingots','bricks','glass'].includes(kind)){
  const wood='#916946',metal='#b5c3c0';
  if(kind==='arrows'||kind==='staff'){
   for(let i=kind==='staff'?0:-1;i<=(kind==='staff'?0:1);i++){
    const x=i*.105;
    box(x,0,.055,.043,id==='bolts'?.49:.81,.055,wood,i*.035);
    box(x,kind==='staff'?-.29:.39,.083,.099,.12,.028,metal,i*.04);
    if(kind==='arrows')box(x,-.29,.079,.076,.16,.058,'#dad1b8',i*.09);
   }
  }else if(kind==='blade'||kind.endsWith('Head')){
   box(0,0,.05,kind==='blade'?.138:.51,kind==='blade'?.88:.31,.086,metal,.19);
   if(kind!=='blade')box(-.18,-.12,.041,.16,.17,.109,'#5e686a',.12);
   else m.tri([-.073,.43,.132],[.05,.45,.13],[0,.61,.1],'#d5dfd8');
  }else if(kind==='frame'){
   for(const x of [-.32,.32])box(x,0,.026,.082,.67,.1,wood);
   for(const y of [-.29,.29])box(0,y,.05,.65,.07,.10,wood);
  }else if(kind==='mail'||kind==='fittings'){
   for(let i=-2;i<=2;i++)ring(m,i*.15,i%2*.10,0,.09,.052,.038,metal,false,10);
  }else{
   const tone=kind==='bricks'?'#b37663':kind==='glass'?'#8fc9c5':metal;
   for(let i=0;i<3;i++)box((i-1)*.095,0,.083*i,.54,.33,.083,tone,i*.13);
  }
 }else if(kind==='scroll'){
  box(0,0,.045,.44,.59,.066,'#e1bf87',.12);
  for(const x of [-.189,.189])box(x,0,.09,.11,.63,.087,'#bc8f5f',.12);
  box(0,0,.123,.23,.052,.039,'#b45450',.12);
 }else if(kind==='sack'){
  prism(m,0,0,0,.29,.23,.34,'#a28760',9,.74);prism(m,0,0,.34,.18,.14,.117,'#d0bf8b',8,.68);
  ring(m,0,0,.414,.135,.103,.037,'#82603f',false,9);
 }else if(kind==='leaf'){
  for(let i=-1;i<=1;i++)prism(m,i*.141,0,.02,.085,.28,.061,'#91a078',8,.79,i*.38);
 }else{
  // No invented appearance for unmodeled content; the caller shows a label.
  return false;
 }
 return true;
}

export function objectPreviewMesh(token){
 if(typeof token!=='string')return null;
 const colon=token.indexOf(':'),category=token.slice(0,colon),kind=token.slice(colon+1);
 const mesh=new RealmMesh();
 if(category==='build'&&Object.hasOwn(BUILD,kind)){
  models.addBuildingModel(mesh,{id:'catalog:'+kind,type:kind,x:0,y:0,hp:100,radius:BUILD[kind][2],level:1,builtAt:0,angle:0},0);
 }else if(category==='build'&&walls.has(kind)){
  models.addWorldProp(mesh,'wall',{a:{x:-1.27,y:0},b:{x:1.27,y:0},kind:['woodWall','fort-woodGate'].includes(kind)?'wood':'stone',walkable:true,
   ...(kind==='fort-stair'?{stair:{side:1}}:{}),...(kind==='fort-tower'?{towerActive:true}:{}),
   ...(/gate/i.test(kind)?{gate:{span:/double|house/i.test(kind)?'double':'single',open:false}}:{})},0);
 }else if(category==='item'&&Object.hasOwn(FURNITURE_ITEMS,kind)){
  const definition=FURNITURE_ITEMS[kind],object={...definition,x:0,y:0,z:0,angle:0};
  if(definition.portableOnly){
   if(!models.addEquipmentModel?.(mesh,kind,{lit:true}))models.addPortableLightModel(mesh,{x:0,y:0,aimX:1,aimY:0},0,{kind:definition.kind,mode:'hand'});
  }else if(definition.yardKind)models.addYardProp(mesh,{...object,kind:definition.yardKind},0);
  else models.addFurnitureModel(mesh,object,0);
 }else if(category==='item'&&names.has(kind)){
  if(!models.addEquipmentModel?.(mesh,kind)&&!smallObject(mesh,kind,category)){
   if(['sack','bag','backpack'].includes(kind))smallObject(mesh,'flour','item');
   else return null;
  }
 }else if(category==='part'&&Object.hasOwn(GEAR_PARTS,kind)||category==='rune'&&Object.hasOwn(GEAR_RUNES,kind)){
  if(!smallObject(mesh,kind,category))return null;
 }else return null;
 return mesh.values.length?mesh:null;
}
const meshCache=new Map();
const cached=key=>{
 if(meshCache.has(key))return meshCache.get(key);
 const mesh=objectPreviewMesh(key);
 if(meshCache.size>=36)meshCache.delete(meshCache.keys().next().value);
 meshCache.set(key,mesh);return mesh;
};
export function drawObjectPreview(canvas,token,turn=-.72){return drawStudioMesh(canvas,cached(token),turn);}
const beastsByShape=Object.fromEntries(Object.entries(WILD_BEASTS).map(([kind,definition])=>[definition.shape,kind]));
const validKind=(catalog,kind)=>typeof kind==='string'&&Object.hasOwn(catalog,kind);
const humanStudy={pitch:.25,portraitLight:true};
const animalStudy={pitch:.27,portraitLight:true,widthFill:.88};
export function drawInventoryPortrait(canvas,actor,packPose,seed){
 const mesh=new RealmMesh(),pose={...actor,x:0,y:0,hp:100,dead:false,aimX:1,aimY:0,
  stride:0,gait:0,guardHeld:false,guardUntil:0,sneaking:false,combatCue:null,presentation:null,
  seatPose:0,workPose:null,toolPose:null,packPose};
 const tame=validKind(LIVESTOCK,pose.animal),wild=validKind(WILD_BEASTS,pose.wild);
 if(tame)addReliefLivestock(mesh,pose,0,0);
 else models.addActorModel(mesh,pose,0,0,0,seed,true);
 // Animals are shown three-quarter side-on so their snout, legs and tail
 // read clearly. Humans get a lower, front-facing camera and a soft fill.
 const creature=tame||wild;
 return drawStudioMesh(canvas,mesh,creature ? .53 : 1.38,.88,creature?animalStudy:humanStudy);
}
export function drawRemainsPortrait(canvas,drop,seed,original=null){
 const c=drop?.corpse;if(!c)return false;
 const detail={...original,...c.portrait},equipment=c.equipment??{};
 let wild=validKind(WILD_BEASTS,c.wild)?c.wild:beastsByShape[c.shape],animal=null;
 if(c.livestock||validKind(LIVESTOCK,c.wild))animal=validKind(LIVESTOCK,c.wild)?c.wild:c.shape;
 if(wild==='slime'&&!detail.oozeColor){
  detail.oozeColor=Object.entries(OOZE_PROFILES).find(([,o])=>o.color===c.color||o.label===c.name)?.[0];
 }
 if(!wild&&!animal&&c.shape&&c.shape!=='person'){
  // Legacy or unknown non-human remains are not given a human body.
  const mesh=new RealmMesh();models.addWorldProp(mesh,'corpse',{x:0,y:0,corpse:{...c,angle:0}},0);
  return drawStudioMesh(canvas,mesh,.53,.88,animalStudy);
 }
 const row=slot=>equipment[slot]?.item,actor={...detail,id:original?.id??drop.id,name:c.name,
  wild,animal,stage:c.juvenile?'juvenile':detail.stage,appearance:detail.appearance??c.appearance,
  creature:wild||animal?null:detail.creature??(!c.person&&/^(?:Orc|Goblin|Hobgoblin|Wight|Ogre|Stone Giant)\b/i.test(c.name??'')?c.name:null),
  weapon:row('right'),offhand:row('left'),armor:row('armor'),backWeapon:row('back'),hipWeapon:row('hip')};
 return drawInventoryPortrait(canvas,actor,{},seed);
}
function drawStudioMesh(canvas,mesh,turn,heightFill=.72,style=null){
 const ctx=canvas?.getContext?.('2d');
 if(!ctx)return false;
 const W=canvas.width,H=canvas.height;
 ctx.clearRect(0,0,W,H);
 if(!mesh?.values?.length)return false;
 const c=Math.cos(turn),s=Math.sin(turn),lo=style?Math.sin(style.pitch):.48,hi=style?Math.cos(style.pitch):.89,points=[],faces=[];
 if(style?.portraitLight){
  const wash=ctx.createRadialGradient(W*.50,H*.37,0,W*.50,H*.47,H*.58);
  wash.addColorStop(0,'#b2a28c45');wash.addColorStop(.58,'#746a5946');wash.addColorStop(1,'#17191500');
  ctx.fillStyle=wash;ctx.fillRect(0,0,W,H);
 }
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(let i=0;i<mesh.values.length;i+=6){
  const m=mesh.values,x=c*m[i]-s*m[i+1],t=s*m[i]+c*m[i+1],z=m[i+2],y=t*lo-z*hi;
  points.push([x,y,t*hi+z*lo]);
  minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
 }
 const w=maxX-minX,h=maxY-minY,k=Math.min(W*(style?.widthFill??.80)/Math.max(w,.001),H*heightFill/Math.max(h,.001));
 const sx=(W-k*(maxX+minX))/2,sy=(H-k*(maxY+minY))/2;
 ctx.beginPath();ctx.ellipse(W/2,Math.min(H*.91,sy+maxY*k+5),Math.min(W*.31,Math.max(17,w*k*.35)),Math.max(4,H*.055),0,0,Math.PI*2);
 ctx.fillStyle='#06090779';ctx.fill();
 for(let i=0;i<points.length;i+=3){
  const a=points[i],b=points[i+1],d=points[i+2],m=mesh.values,j=i*6+3;
  const color=m.slice(j,j+3).map(v=>Math.max(0,Math.min(255,Math.round(style?.portraitLight?265*v+37*(1-v):v*265))));
  faces.push([a[2]+b[2]+d[2],a,b,d,'rgb('+color.join(',')+')']);
 }
 // Orthographic depth painter; explicit geometry, not symbols or thumbnails.
 faces.sort((a,b)=>a[0]-b[0]);
 for(const [,a,b,d,color] of faces){
  ctx.beginPath();ctx.moveTo(sx+a[0]*k,sy+a[1]*k);ctx.lineTo(sx+b[0]*k,sy+b[1]*k);ctx.lineTo(sx+d[0]*k,sy+d[1]*k);ctx.closePath();
  ctx.fillStyle=color;ctx.fill();
 }
 return true;
}

export function objectStudioMarkup(content){
 return '<div class="object-studio"><aside class="object-study" aria-label="Object preview">'+
  '<div class="object-study-cap"><span>Object preview</span><button type="button" data-object-turn aria-label="Turn object" title="Turn object">↻</button></div>'+
  '<div class="object-study-frame"><canvas width="360" height="280" aria-hidden="true"></canvas><small data-object-empty>Point at or select an entry to preview it.</small></div>'+
  '<div class="object-study-caption"><strong data-object-title>Browse objects</strong><small data-object-mass></small></div></aside>'+
  '<div class="object-studio-content">'+content+'</div></div>';
}
export function mountObjectStudio(root,{massLabel=()=>''}={}){
 const previewSelector='[data-object-preview]',defaults='.rpg-entry[aria-current="true"][data-object-preview]';
 let state=null,active=null,facade=null,canvas=null,rendered=null,pending=0,geometry=false;
 const card=el=>el?.closest?.(previewSelector)??el?.closest?.('.object-recipe,.loot-card,.object-inline-recipe')?.querySelector?.(previewSelector);
 const visible=el=>!!el?.getClientRects?.().length;
 const initial=()=>[...root.querySelectorAll(defaults+','+previewSelector)].find(el=>el.matches(defaults)&&visible(el))??
  [...root.querySelectorAll(previewSelector)].find(visible);
 const describe=el=>el?{token:el.dataset.objectPreview,name:el.dataset.objectName}:null;
 const win=root.ownerDocument.defaultView;
 function paint(){
  pending=0;
  const frame=root.querySelector('.object-study'),cv=frame?.querySelector('canvas');
  if(!cv){canvas=null;rendered=null;return;}
  const current=active,token=current?.token||'',turn=state?.objectPreviewTurn??-.72;
  const key=token+'/'+turn;
  if(cv!==canvas||rendered!==key){canvas=cv;rendered=key;geometry=token?drawObjectPreview(cv,token,turn):false;}
  const caption=frame.querySelector('[data-object-title]'),blank=frame.querySelector('[data-object-empty]');
  caption.textContent=current?.name||(token&&display(token.split(':')[1]))||'Browse objects';
  blank.hidden=geometry;
  blank.textContent=token?'No object model available.':'Point at or select an entry to preview it.';
  frame.querySelector('[data-object-turn]').disabled=!geometry;
  frame.querySelector('[data-object-mass]').textContent=token?massLabel(token):'';
  frame.dataset.previewed=token;
 }
 function queue(){if(!pending)pending=win.requestAnimationFrame(paint);}
 function focus(el,commit=false){
  if(!state||!visible(el)||!root.contains(el))return;
  const next=describe(el);
  if(active?.token!==next.token||active?.name!==next.name){state.objectPreviewTurn=-.72;active=next;queue();}
  if(commit)state.objectPreviewSelection=active;
 }
 root.addEventListener('pointerover',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')focus(card(e.target));});
 root.addEventListener('focusin',e=>{if(!e.target?.matches?.('summary'))focus(card(e.target));});
 root.addEventListener('click',e=>{
  if(e.target?.closest?.('[data-object-turn]')){
   if(geometry&&state){state.objectPreviewTurn=(state.objectPreviewTurn??-.72)+Math.PI/6;queue();}
   return;
  }
  const el=card(e.target);if(el)focus(el,true);
  const group=e.target?.closest?.('summary')?.parentElement;
  if(group?.matches?.('[data-craft-furniture],[data-craft-bandages],[data-pack-recipes],.rpg-fieldcraft')){
   // Browser restores disclosures as presentation, not as user actions.
   // Only a player's click/keyboard activation should select a new model.
   win.setTimeout(()=>{
    if(!state||!group.isConnected||!group.open)return;
    const first=[...group.querySelectorAll(previewSelector)].find(visible);if(first)focus(first,true);
   },0);
  }
 });
 root.addEventListener('change',e=>{
  const target=e.target;
  if(state&&target.matches?.('select[data-gear-change="gearKind"]')){
   active={token:'item:'+target.value,name:target.selectedOptions[0]?.textContent};state.objectPreviewSelection=active;state.objectPreviewTurn=-.72;queue();
  }
 });
 return {sync(context,redrawn=false){
  const next=root.querySelector('.object-study');
  if(!next){state=null;active=null;facade=null;canvas=null;rendered=null;return;}
  const same=state===context;
  if(same&&facade===next&&!redrawn)return;
  state=context;facade=next;
  const found=initial(),assembly=root.querySelector('select[data-gear-change="gearKind"]');
  const saved=(same?active:null)??state.objectPreviewSelection;
  // A user's choice persists while the passive realm redraws; switching
  // lists picks the first visible entry instead of showing a stale object.
  const stillListed=saved&&[...root.querySelectorAll(previewSelector)].some(el=>el.dataset.objectPreview===saved.token&&visible(el));
  active=assembly?{token:'item:'+assembly.value,name:assembly.selectedOptions[0]?.textContent}:
   stillListed?saved:describe(found);
  queue();
 }};
}

// Hover is informational; click, touch or Enter pins an actionable popup. The
// native popover stacks above the movable/scrollable character window, but stays
// in its DOM for the existing, authority-backed inventory action handlers.
export function mountInventoryPopups(root,{massLabel=()=>'',canOpen=()=>true}={}){
 const dialog=root.closest('dialog'),win=root.ownerDocument.defaultView,doc=root.ownerDocument;
 const triggers='[data-item-popup],.character-crafting [data-object-preview]';
 let context=null,on=false,active=null,popup=null,anchor=null,draft=null,putFocus=false,pointerButtonAt=-Infinity;
 const item=e=>{const b=e?.closest?.(triggers);return b&&root.contains(b)&&!popup?.contains(b)?b:null;};
 const key=b=>b.dataset.itemPopup??b.dataset.objectPreview;
 const isOpen=()=>on&&dialog?.open&&!dialog?.hasAttribute('data-sheet-minimized')&&canOpen();
 const present=el=>!!el?.isConnected&&!!el.getClientRects().length;
 let touch=null,skipTouchClick=0;
 const split=b=>b.hasAttribute('data-inventory-item');
 function stopTouch(){
  if(!touch)return;
  win.clearTimeout(touch.timer);
  if(touch.fired)skipTouchClick=win.performance.now()+550;
  touch=null;
 }
 function beginTouch(e){
  pointerButtonAt=win.performance.now();
  const b=item(e.target);
  if(e.pointerType!=='touch'||!e.isPrimary||!b||!split(b)||!isOpen())return;
  stopTouch();
  const press={b,id:e.pointerId,x:e.clientX,y:e.clientY,fired:false};
  touch=press;
  press.timer=win.setTimeout(()=>{
   if(touch!==press||!isOpen()||!present(b))return;
   press.fired=true;
   show(b,{clientX:press.x,clientY:press.y,detail:1},true,'actions');
  },485);
 }
 function mark(){for(const el of root.querySelectorAll('[aria-expanded="true"][data-item-popup],.character-crafting [aria-expanded="true"][data-object-preview]'))if(el!==anchor)el.removeAttribute('aria-expanded');
  if(active?.pinned&&present(anchor))anchor.setAttribute('aria-expanded','true');
  else anchor?.removeAttribute('aria-expanded');
 }
 function hide(focus=false){
  const previous=anchor;active=null;anchor=null;draft=null;putFocus=false;mark();
  if(popup){try{if(popup.matches(':popover-open'))popup.hidePopover();}catch{}popup.remove();popup=null;}
  if(focus&&present(previous)){pointerButtonAt=win.performance.now();previous.focus({preventScroll:true});}
 }
 function place(){
  if(!popup||!active)return;
  const edge=8,view=win.visualViewport,ox=view?.offsetLeft??0,oy=view?.offsetTop??0,
   width=view?.width??win.innerWidth,height=view?.height??win.innerHeight;
  const desiredWidth=Math.max(110,Math.min(340,width-2*edge)),maxHeight=Math.max(40,Math.min(420,height-2*edge));
  popup.style.width=desiredWidth+'px';popup.style.maxHeight=maxHeight+'px';
  const a=active.point??(present(anchor)?anchor.getBoundingClientRect():null);
  const x=a?.x??a?.left??ox+width*.5,y=a?.y??a?.top??oy+height*.25;
  const r=popup.getBoundingClientRect(),bound=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const fitsRight=x+16+r.width<=ox+width-edge,fitsLeft=x-r.width-14>=ox+edge;
  let top,left;
  if(fitsRight||fitsLeft){
   left=fitsRight?x+16:x-r.width-14;
   top=bound(y+12,oy+edge,oy+height-r.height-edge);
  }else{
   const above=y-oy-edge-12,below=oy+height-y-edge-12,useBelow=below>=r.height||below>=above;
   popup.style.maxHeight=Math.max(24,Math.min(maxHeight,useBelow?below:above))+'px';
   top=useBelow?y+12:y-popup.getBoundingClientRect().height-12;
   left=bound(x-r.width/2,ox+edge,ox+width-r.width-edge);
  }
  popup.style.left=left+'px';popup.style.top=top+'px';
 }
 function render(){
  if(!active||!isOpen()||!present(anchor)){hide();return;}
  const token=anchor.dataset.objectPreview??'',title=anchor.dataset.objectName??anchor.getAttribute('aria-label')??anchor.textContent.trim();
  const t=[...root.querySelectorAll('template[data-item-popup-content]')].find(el=>el.dataset.itemPopupContent===active.key);
  if(!popup?.isConnected){popup=doc.createElement('section');popup.className='pixel-item-popover';
   popup.setAttribute('popover','manual');root.append(popup);
   try{popup.showPopover();}catch{popup.setAttribute('data-popover-fallback','');}
  }
  popup.toggleAttribute('data-pinned',active.pinned);
  popup.dataset.itemMenu=active.mode;
  popup.setAttribute('aria-label',active.mode==='actions'?title+' actions':title||'Item information');
  popup.setAttribute('role',active.pinned?'dialog':'tooltip');
  popup.replaceChildren();
  if(active.pinned){
   const close=doc.createElement('button');close.type='button';close.dataset.closeItemPopup='';close.className='pixel-popover-close';
   close.setAttribute('aria-label',active.mode==='actions'?'Close item actions':'Close item information');close.textContent='×';popup.append(close);
  }
  if(token&&active.mode!=='actions'){
   const canvas=doc.createElement('canvas');canvas.width=176;canvas.height=132;canvas.setAttribute('aria-hidden','true');
   if(drawObjectPreview(canvas,token))popup.append(canvas);
  }
  const body=doc.createElement('div');body.className='pixel-popover-details';
  if(t)body.append(t.content.cloneNode(true));
  else{
   const h=doc.createElement('h3');h.textContent=title;body.append(h);
   const row=anchor.closest('.object-recipe,.object-inline-recipe');
   const details=row?.querySelector('small')?.textContent;
   if(details){const p=doc.createElement('p');p.textContent=details;body.append(p);}
   if(row){
    const actions=doc.createElement('div');actions.className='rpg-actions';actions.dataset.popupActions='';
    for(const control of [...row.querySelectorAll('button')].filter(el=>el!==anchor&&!el.hasAttribute('data-object-preview')))actions.append(control.cloneNode(true));
    if(actions.childElementCount)body.append(actions);
   }
  }
  if(active.mode==='actions'){
   const cap=body.querySelector('[data-grid-stack-size]')?.dataset.gridStackSize;
   const actions=[...body.querySelectorAll('[data-popup-actions]')];
   const h=doc.createElement('h3');h.textContent=title+' actions';body.replaceChildren(h);
   if(actions.length){const list=doc.createElement('div');if(cap)list.dataset.gridStackSize=cap;list.append(...actions);body.append(list);}
   else {const empty=doc.createElement('p');empty.className='dim';empty.textContent='No actions available for this item.';body.append(empty);}
  }else{
   if(token){const mass=massLabel(token);if(mass){const note=doc.createElement('small');note.className='pixel-popup-mass';note.textContent=mass;body.append(note);}}
   if(!active.pinned||active.mode==='info'){
    const instructions=doc.createElement('small');instructions.className='pixel-popup-hint';
    instructions.textContent=active.mode==='info'?'Right-click or hold for actions.':'Select for actions';body.append(instructions);
   }
  }
  for(const actions of [...body.querySelectorAll('[data-popup-actions]')])actions.hidden=!active.pinned||active.mode==='info';
  const cap=Number(body.querySelector('[data-grid-stack-size]')?.dataset.gridStackSize);
  if(Number.isSafeInteger(cap)&&cap>0)for(const input of body.querySelectorAll('input[data-transfer-amount]'))input.max=String(Math.min(Number(input.max)||999,cap));
  popup.append(body);mark();place();
  if(draft?.key&&active.pinned){const matching=[...popup.querySelectorAll('input[data-transfer-amount]')].find(e=>e.dataset.quantityKey===draft.key);if(matching)matching.value=draft.value;}
  if(putFocus&&active.pinned){putFocus=false;(popup.querySelector('[data-popup-actions] button:not([disabled]),[data-popup-actions] input:not([disabled])')??popup.querySelector('[data-close-item-popup]'))?.focus({preventScroll:true});}
 }
 function show(b,e,pinned,request=null){
  if(!isOpen()||!present(b)||b.disabled)return;
  const stamp=key(b);if(!stamp)return;
  const mode=split(b)?request==='actions'?'actions':'info':'combined';
  if(!pinned&&active?.pinned)return;
  if(active?.key===stamp&&active.pinned===pinned&&active.mode===mode&&anchor===b&&popup?.isConnected)return;
  const previous=active?.key;if(previous!==stamp||active.mode!==mode)draft=null;
  anchor=b;active={key:stamp,pinned,mode,point:(!pinned||e?.detail!==0)&&Number.isFinite(e?.clientX)&&Number.isFinite(e?.clientY)?{x:e.clientX,y:e.clientY}:null};
  putFocus=pinned&&(e?.detail===0||e?.type==='keydown');render();
 }
 root.addEventListener('pointerover',e=>{const a=item(e.target);if(a&&(e.pointerType==='mouse'||e.pointerType==='pen')&&a!==item(e.relatedTarget))show(a,e,false);});
 root.addEventListener('pointerout',e=>{if(active&&!active.pinned&&anchor===item(e.target)&&anchor!==item(e.relatedTarget))hide();});
 root.addEventListener('pointerdown',beginTouch,true);
 win.addEventListener('pointermove',e=>{if(touch?.id===e.pointerId&&!touch.fired&&Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>=5)stopTouch();},true);
 win.addEventListener('pointerup',e=>{if(touch?.id===e.pointerId)stopTouch();},true);
 win.addEventListener('pointercancel',e=>{if(touch?.id===e.pointerId)stopTouch();},true);
 win.addEventListener('blur',stopTouch);
 root.addEventListener('contextmenu',e=>{
  const b=item(e.target);if(!b||!split(b)||!isOpen())return;
  e.preventDefault();e.stopPropagation();
  if(touch)touch.fired=true;
  show(b,{clientX:e.clientX,clientY:e.clientY,detail:1},true,'actions');
 });
 root.addEventListener('focusin',e=>{const a=item(e.target);if(a&&win.performance.now()-pointerButtonAt>230)show(a,null,false);});
 root.addEventListener('focusout',e=>{if(active&&!active.pinned&&anchor===item(e.target)&&anchor!==item(e.relatedTarget))hide();});
 root.addEventListener('click',e=>{
  if(e.target.closest('[data-close-item-popup]')){hide(true);return;}
  const a=item(e.target);if(a&&split(a)&&e.detail&&win.performance.now()<skipTouchClick){skipTouchClick=0;e.preventDefault();e.stopImmediatePropagation();return;}
  if(a)show(a,e,true);
 });
 root.addEventListener('input',e=>{if(active?.pinned&&popup?.contains(e.target)&&e.target.matches('[data-transfer-amount]'))
  draft={key:e.target.dataset.quantityKey,value:e.target.value};
 });
 doc.addEventListener('pointerdown',e=>{if(active?.pinned&&!popup?.contains(e.target)&&!item(e.target))hide();},true);
 doc.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&active){e.preventDefault();e.stopPropagation();hide(active.pinned);return;}
  if((e.key==='ContextMenu'||e.key==='F10'&&e.shiftKey)&&isOpen()){
   const b=item(e.target);if(b&&split(b)){e.preventDefault();e.stopImmediatePropagation();show(b,e,true,'actions');return;}
  }
  if(e.key==='Enter'&&!e.repeat&&!e.isComposing&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&isOpen()){
   const button=item(e.target);if(button){e.preventDefault();e.stopPropagation();show(button,e,true);}
  }
 },true);
 win.addEventListener('resize',place);win.visualViewport?.addEventListener('resize',place);
 new MutationObserver(()=>{if(!isOpen()&&active)hide();}).observe(dialog,{attributes:true,attributeFilter:['open','data-sheet-minimized']});
 return {close:hide,heldActions:()=>!!touch?.fired,sync(next,enabled){
  if(!enabled||context!==next){stopTouch();hide();context=next;on=enabled;return;}
  on=enabled;if(!active||!isOpen())return;
  if(!present(anchor)){
   anchor=[...root.querySelectorAll(triggers)].find(el=>key(el)===active.key&&present(el))??null;
   if(!anchor){hide();return;}render();
  }
 }};
}
