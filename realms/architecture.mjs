/* Site styles are original interpretations of medieval building types. The
 * shape is in each building's local frame: +X is always the door approach.
 * Beveled foundations change the actual room walls, not the lot/setback. */
export const TENT_RADIUS=.95,WAR_TENT_SCALE=1.5,WAR_TENT_RADIUS=Math.round(TENT_RADIUS*WAR_TENT_SCALE*1000)/1000;
const architectureStyles=Object.freeze({
 flag:['Claim flag','banner',0,'#806144','#aa7256'],
 tent:['Tent','canvas',0,'#a68562','#ccb78e'],
 warTent:['War tent','canvas',0,'#807053','#ad9b75'],
 warCommand:['Command tent','canvas',0,'#80664c','#817f62'],
 posthouse:['Post Office','gable',0,'#b8a289','#8d5144'],
 cemetery:['Cemetery lodge','gable',.10,'#a59a83','#57574d'],
 trapperYard:['Trappers yard','shed',.16,'#907352','#775843'],
 hovel:['Hut','thatch',0,'#be9c72','#a4874f'],
 house:['Hovel','gable',0,'#d2b897','#9e5848'],
 home:['House','jetty',0,'#c8ac85','#854941'],
 gatherer:['Gatherer','shed',.25,'#baaa7a','#86845b'],
 well:['Well','open',0,'#aaa490','#5b8891'],
 lumber:['Lumberyard','shed',0,'#a17751','#966440'],
 mine:['Mineshaft','turf',.38,'#827a71','#6a734e'],
 store:['Storehouse','barn',0,'#b0946a','#7e7955'],
 granary:['Granary','hayloft',0,'#ab895f','#947246'],
 armory:['Armory','buttress',.12,'#8e8d83','#514e59'],
 market:['Market','pavilion',.36,'#cbad8b','#b17250'],
 bank:['Bank','buttress',.29,'#a6a192','#876f56'],
 tavern:['Tavern','hall',.16,'#c49a70','#874931'],
 school:['School','schoolbell',.16,'#c6aa78','#42625d'],
 smith:['Blacksmith','forge',.19,'#9b8a79','#645866'],
 builder:['Construction Hut','shed',.16,'#aa8b64','#746244'],
 jail:['Jail','buttress',.16,'#8f8a80','#534b4a'],
 barracks:['Barracks','hall',0,'#a49b8c','#964f45'],
 range:['Archery range','lean',0,'#ae9869','#777d55'],
 university:['University','clerestory',.29,'#b3a9a1','#755d83'],
 tower:['Watchtower','crenel',.81,'#969489','#85806e'],
 bloomery:['Bloomery','forge',.30,'#9b8270','#784f48'],
 joinery:['Joinery','shed',0,'#b69371','#986949'],
 tannery:['Tannery','lean',.23,'#9d846d','#87775f'],
 dyehouse:['Dyehouse','clerestory',.22,'#b5a086','#865d74'],
 pottery:['Potter’s kiln','kiln',.37,'#b6927c','#a46753'],
 glassworks:['Glassworks','kiln',.32,'#a9a69b','#57847f'],
 gristmill:['Gristmill','mill',.66,'#b2a28a','#82745c'],
 bakehouse:['Bakehouse','forge',.22,'#c6a281','#995838'],
 loomhouse:['Loomhouse','jetty',.18,'#b8a29a','#756984'],
 farmstead:['Farmstead','hayloft',0,'#ba9f76','#a58450']
});
const architectureGenericStyle=Object.freeze(['Workshop','gable',0,'#ba9c79','#886759']);
// Legacy exterior styles remain stable; expanded houses also use the style index for the floorplan.
const residentialExteriors={
 tent:[
  ['A-frame','ridge','linen'],['High ridge','ridge','oat'],['Bell tent','bell','sand'],['Round pavilion','bell','sage'],
  ['Bowed ridge','bow','russet'],['Wedge shelter','wedge','sand'],['Double awning','awning','oat'],['Tall pavilion','bell','linen'],
  ['Forester lean-to','wedge','sage'],['Stripe pavilion','bell','russet']
 ],
 hovel:[
  ['Long cruck','cruck','straw'],['Stone croft','turf','moss'],['Wattle cottage','thatch','straw'],['Planked cot','shed','cedar'],
  ['Slate cottage','gable','slate'],['Rubble croft','lowhip','slate'],['Reed hut','halfhip','reed'],['Cob cottage','lobby','straw'],
  ['Upland bothy','lean','moss'],['Hipped cottage','lowhip','reed']
 ],
 house:[
  ['Open hall','hall','straw'],['Jettied shop-house','jetty','tile'],['Cross-gabled townhouse','cross','slate'],['Quarry house','gable','slate'],
  ['Recessed hall','wealden','tile'],['Hall-and-parlour','halfhip','reed'],['Hipped merchant house','lowhip','tile'],['Planked town house','lobby','cedar'],
  ['Stepped-gable house','stepped','tile'],['Long hall with lantern','clerestory','reed']
 ],
 home:[
  ['Wealden hall house','wealden','tile'],['Cross-wing manor','cross','slate'],['Clerestory hall','clerestory','cedar'],['Stone chamber block','stepped','slate'],
  ['Tall jettied townhouse','jetty','tile'],['Hipped manor','pavilion','tile'],['Manor with stair turret','turret','slate'],['Double-gabled manor','double','tile'],
  ['Corbelled stone hall','buttress','slate'],['Long court hall','halfhip','reed']
 ]
};
const houseRoofInks={straw:'#a78548',moss:'#677653',cedar:'#7f604c',slate:'#555a66',reed:'#968154',tile:'#945745',
 linen:'#d5c0a1',oat:'#b9ab8a',sand:'#c1966b',sage:'#859277',russet:'#a87762'};
const houseMaterials={
 hovel:['frame','rubble','frame','board','frame','rubble','frame','cob','rubble','cob'],
 house:['frame','frame','frame','ashlar','frame','cob','rubble','board','brick','frame'],
 home:['frame','ashlar','frame','ashlar','frame','brick','ashlar','frame','rubble','ashlar']
};
// Role landmarks are part of the model, not interactable clutter. Keep them
// inside the existing footprint except for ordinary eaves and sign brackets.
const roleExterior={
 flag:['banner','board','cloth'],warTent:['canvas','cloth','none'],warCommand:['canvas','cloth','command'],
 gatherer:['lean','board','bins'],well:['open','rubble','well'],lumber:['shed','board','timber'],mine:['turf','rubble','adit'],
 store:['barn','board','loading'],granary:['hayloft','board','hay'],armory:['buttress','ashlar','treasury'],builder:['shed','frame','hoist'],market:['pavilion','frame','arcade'],bank:['buttress','ashlar','treasury'],
 tavern:['hall','frame','inn'],school:['schoolbell','frame','school'],smith:['forge','rubble','anvil'],
 cemetery:['gable','ashlar','none'],posthouse:['gable','frame','post'],trapperYard:['lean','board','rack'],barracks:['hall','ashlar','arms'],
 range:['lean','board','target'],university:['clerestory','ashlar','college'],tower:['crenel','ashlar','watch'],
 bloomery:['forge','rubble','smelt'],joinery:['shed','frame','bench'],tannery:['lean','board','vats'],
 loomhouse:['jetty','frame','loom'],dyehouse:['clerestory','rubble','drying'],pottery:['kiln','brick','pots'],
 glassworks:['kiln','brick','glass'],gristmill:['mill','rubble','waterwheel'],bakehouse:['forge','brick','oven'],
 farmstead:['hayloft','board','hay']
};
export function exteriorVariant(b,plan){
 if(!residentialExteriors[b?.type])return 0;
 if(b.roomDesign===1)return expandedStyleIndex(b);
 let n=2166136261;
 const identity=String(b.id??[b.x??0,b.y??0].join('/'))+'/'+(plan?.variant??0);
 for(let i=0;i<identity.length;i++){n^=identity.charCodeAt(i);n=Math.imul(n,16777619);}
 return (n>>>0)%10;
}
// Canvas camps use canonical building IDs for work, stock and trade. The
// persisted descriptor only overrides the shell and its residential capacity.
const campTentShapes=[
 ['ridge',.91,.60,.05,1.25],
 ['bow',.79,.72,.24,1.42],
 ['wedge',.93,.58,.04,1.35],
 ['awning',.85,.66,.08,1.30],
 ['bell',.80,.74,.59,1.45]
];
const campTentColors={
 Orc:['Orc long tent','#776159','#472c30'],
 Goblin:['Goblin sleeping tent','#817252','#515d3e'],
 store:['Supply tent','#8c7356','#8d6546'],
 gatherer:['Foragers’ tent','#777d54','#6c835a'],
 lumber:['Timberwork tent','#8f7455','#a28254'],
 barracks:['War tent','#744d50','#791f34'],
 market:['Barter tent','#8c7053','#807355']
};
export function campTentProfile(b){
 const p=b?.campTent,shape=campTentShapes[p?.variant];
 if(!shape||!Number.isInteger(p.variant)||p.role!==b.type)return null;
 const home=p.kind==='home'&&b.type==='tent'&&(p.race==='Orc'||p.race==='Goblin'),
  business=p.kind==='business'&&['store','gatherer','lumber','barracks','market'].includes(b.type);
 if(!home&&!business)return null;
 const [landmark,w,h,cut,height]=shape,[name,wall,tiles]=campTentColors[home?p.race:b.type];
 return {name,styleName:name,roof:'canvas',bevel:cut,w,h,cut,wall,tiles,variant:p.variant,
  material:'cloth',landmark,covering:'cloth',kind:p.kind,race:home?p.race:null,
  capacity:home?(p.race==='Orc'?4:6):0,height:height*(business?1.49:p.race==='Goblin'?.90:1)};
}
export function architectureStyle(b,plan){
 const camp=campTentProfile(b);if(camp)return camp;
 const [name,oldRoof,bevel,wall,oldTiles]=architectureStyles[b.type]??architectureGenericStyle;
 const variant=exteriorVariant(b,plan),house=residentialExteriors[b.type]?.[variant];
 if(house){
  const [styleName,roof,ink]=house;
  const material=houseMaterials[b.type]?.[variant]??'cloth';
  const facade=({rubble:'#a19687',ashlar:'#bcb4a4',brick:'#a86e54',board:'#99785c',cob:'#cbbc99'})[material]??wall;
  return {name,styleName,roof:b.type==='tent'?'canvas':roof,bevel,wall:facade,tiles:houseRoofInks[ink],
    variant,material,landmark:b.type==='tent'?roof:'residence',
    covering:ink==='straw'||ink==='reed'?'thatch':ink==='moss'?'turf':ink==='cedar'?'shingle':ink==='slate'?'slate':ink==='tile'?'tile':'cloth'};
 }
 const [roof,material,landmark]=roleExterior[b.type]??[oldRoof,'frame','none'];
 return {name,styleName:name,roof,bevel,wall,tiles:oldTiles,variant,material,landmark,
  covering:roof==='turf'?'turf':material==='board'?'shingle':material==='brick'?'tile':material==='ashlar'||roof==='forge'?'slate':'tile'};
}
export const residentialStyleCount=type=>residentialExteriors[type]?.length??0;
const roleRoomAspects=Object.freeze({
 warTent:[.83,.70,.12],warCommand:[.81,.72,.19],cemetery:[.90,.60,.12],posthouse:[.89,.62,.07],trapperYard:[.82,.72,.28],
 gatherer:[.80,.73,.26],lumber:[.92,.58,.10],mine:[.78,.74,.36],store:[.91,.59,.04],granary:[.89,.67,.13],armory:[.86,.73,.18],market:[.79,.74,.30],
 bank:[.82,.70,.33],tavern:[.90,.60,.17],school:[.84,.68,.08],smith:[.81,.71,.19],builder:[.86,.65,.25],
 jail:[.86,.67,.10],barracks:[.88,.63,.14],range:[.93,.56,.04],university:[.80,.72,.32],tower:[.77,.76,.76],
 bloomery:[.83,.68,.34],joinery:[.92,.56,.13],tannery:[.85,.67,.30],dyehouse:[.82,.69,.22],
 pottery:[.79,.74,.41],glassworks:[.85,.66,.39],gristmill:[.76,.77,.68],bakehouse:[.87,.64,.21],
 loomhouse:[.89,.61,.16],farmstead:[.92,.57,.06]
});
const homeAspects=[
 [.91,.59,.05],[.80,.72,.28],[.87,.63,.13],[.92,.57,.08],[.83,.69,.18],
 [.79,.74,.33],[.86,.65,.22],[.84,.67,.13],[.90,.61,.22],[.81,.72,.35]
];
const homeTierAspect={tent:[.008,.012,.12],hovel:[0,0,.07],house:[-.019,.008,0],home:[.012,-.022,.08]};
export function expandedStyleIndex(b){
 let n=2166136261;
 // IDs are stable through saves, relocation and a building's upgrade path.
 if(Number.isInteger(b.roomVariant)&&b.roomVariant>=0&&b.roomVariant<10)return b.roomVariant;
 const identity=Number.isFinite(b.x+b.y)?[Math.round(b.x*16),Math.round(b.y*16)].join('/'):String(b.id??0);
 for(let i=0;i<identity.length;i++){n^=identity.charCodeAt(i);n=Math.imul(n,16777619);}
 return (n>>>0)%10;
}
// Keep the footprint and exterior separate from the furniture arrangement.
// Older buildings keep their saved floor plans and default fixture identifiers.
export const residenceCapacity=b=>campTentProfile(b)?.capacity??({tent:1,hovel:2,house:3,home:4}[b?.type]??0);
export function roomInteriorIndex(b){
 if(Number.isInteger(b?.interiorVariant)&&b.interiorVariant>=0&&b.interiorVariant<5)return b.interiorVariant;
 return expandedStyleIndex(b)%5;
}
export function roomInteriorDesign(b){
 return {roomLayout:1,interiorVariant:roomInteriorIndex(b)};
}
function planPosition(b,u,v){
 switch(roomInteriorIndex(b)){
  case 1:return [u,-v];
  case 2:return [u*.85+.10,v*.87];
  case 3:return [u*.84-.13,-v*.91];
  case 4:return [u*.90+(Math.abs(v)>.20?(v<0?.14:-.14):.10),v*.79];
  default:return [u,v];
 }
}
// The space at the front of a canvas shelter is an entrance, never a leaf.
export const architectureTent=b=>!!b&&(['tent','warTent','warCommand'].includes(b.type)||!!campTentProfile(b));
export function architectureTentHeight(b,variant=architectureStyle(b).variant){
 const camp=campTentProfile(b);
 if(camp)return camp.height;
 const ordinary=1.01+(variant%4)*.14;
 return b.type==='warCommand'?1.53:b.type==='warTent'?(b.radius>=WAR_TENT_RADIUS?ordinary*WAR_TENT_SCALE:1.28):ordinary;
}
export const architectureDoorless=b=>architectureTent(b)&&(b.openTent===true||!!campTentProfile(b));
export function architectureBounds(b){
 const radius=b.radius??.85,cut=architectureStyles[b.type]?.[2]??0,camp=campTentProfile(b);
 if(camp&&!b.campTent.legacy)return {w:radius*camp.w,h:radius*camp.h,gap:camp.kind==='home'?.45:.60,cut:camp.cut};
 if(b.type==='warTent'&&radius>=WAR_TENT_RADIUS)return architectureBounds({...b,type:'tent'});
 if(b.roomDesign===1&&b.type!=='flag'&&b.type!=='well'){
  const tier=homeTierAspect[b.type],base=homeAspects[expandedStyleIndex(b)];
  const [a,c,bevel]=tier?b.roomLayout===1?[.87,.67,b.type==='tent'?.05:.10]:base.map((v,i)=>v+tier[i]):roleRoomAspects[b.type]??[.85,.68,cut];
  return {w:radius*a,h:radius*c,gap:.47,cut:bevel};
 }
 return {w:radius*.85,h:radius*.68,gap:.47,cut};
}
const architectureBevelInset=({w,h,cut})=>Math.min(Math.max(0,h-.34),Math.min(w,h)*cut);
export function architectureOutline(b,pad=0){
 const bounds=architectureBounds(b),{w,h}=bounds,x=w+pad,y=h+pad,s=architectureBevelInset(bounds);
 return s?[[x,-y+s],[x,y-s],[x-s,y],[-x+s,y],[-x,y-s],[-x,-y+s],[-x+s,-y],[x-s,-y]]:
  [[x,-y],[x,y],[-x,y],[-x,-y]];
}
export function architectureContains(bounds,u,v){
 const {w,h,cut}=bounds,a=Math.abs(u),b=Math.abs(v);
 return a<w&&b<h&&(!cut||a+b<w+h-architectureBevelInset(bounds));
}
export function architectureWallAt(bounds,u,v,doorOpen){
 const {w,h,gap,cut}=bounds,a=Math.abs(u),b=Math.abs(v),s=architectureBevelInset(bounds),pad=.14;
 if(Math.abs(v)<h-s+pad){
  if(Math.abs(u+w)<pad)return true;
  if(Math.abs(u-w)<pad&&(b>=gap||!doorOpen))return true;
 }
 if(a<w-s+pad&&Math.abs(b-h)<pad)return true;
 return s>0&&a>w-s-pad&&b>h-s-pad&&Math.abs(a+b-(w+h-s))<pad*Math.SQRT2;
}
export function architectureWindows(b){
 if(!b||b.type==='flag'||b.type==='well'||b.fortWall||architectureTent(b))return [];
 const bounds=architectureBounds(b),{w,h}=bounds,edge=w-architectureBevelInset(bounds);
 if(edge<.43)return [];
 const center=(expandedStyleIndex(b)%5-2)*.11*edge,half=Math.min(.36,edge*.30);
 return [-1,1].map(side=>({from:side*center-half,to:side*center+half,v:side*h,bottom:.60,top:1.42}));
}
export function architectureSightOpening(b,u,v){
 return architectureWindows(b).some(q=>Math.abs(q.v-v)<.15&&u>=q.from&&u<=q.to);
}
export function entranceSign(b){
 if(b?.type==='well'||b?.fortWall)return null;
 const style=architectureStyles[b.type];
 if(b.hp<=0||b.buried||b.noSign||b.type==='flag'||!style||b.door?.concealed&&!b.door.open&&b.door.hp>0)return null;
 const label=campTentProfile(b)?.name??style[0],a=Number.isFinite(b.angle)?b.angle:(b.facing??0)*Math.PI/2;
 const {w,h,cut}=architectureBounds(b),u=w+.12,v=Math.min(h*(1-cut)-.095,.51);
 return {label,...(b.businessHiring===true?{notice:'NOW HIRING'}:{}),u,v,x:b.x+u*Math.cos(a)-v*Math.sin(a),y:b.y+u*Math.sin(a)+v*Math.cos(a),
  z:b.type==='tent'||b.type==='warTent'?.84:1.28,width:Math.max(.38,Math.min(.66,label.length*.053))};
}

// Integral, non-salvageable building lights. Derive them from the actual
// doorway rather than storing two more furniture objects per building.
export function buildingSconce(b,exterior){
 if(!(b?.hp>0)||b.buried||b.type==='well'||b.type==='flag'||b.fortWall||exterior&&b.door?.concealed&&!b.door.open&&b.door.hp>0)return null;
 const {w,h,gap,cut}=architectureBounds(b),front=h-architectureBevelInset({w,h,cut});
 const tent=architectureTent(b);
 const scale=Math.max(.48,Math.min(1,front/.72)),span=Math.max(.045,front-.09*scale);
 // Outside, right is relative to someone facing the entrance (local -Y).
 const v=exterior?-(tent?front*.31:Math.min(span,gap+.15)):h*(tent?.28:.36);
 const inset=tent?.11*scale:.061+.14*scale;
 const z=tent?-.29:0;
 return {id:exterior?'sconce:door':'sconce:hall',kind:'wallSconce',x:exterior?w+inset:-w+inset,y:v,z,
  angle:0,w:.20*scale,d:.27*scale,t:.98,ink:'#4e4b42',trim:'#887761',post:tent,wallX:exterior?w:-w};
}
// Dusk service relights integral sconces on the following realm day.
export function buildingSconceLit(s,b,id){
 const f=b?.magicSconceFuel?.[id];
 if(!f)return true;
 const cal=s?.calendar,elapsed=cal?.version===1&&Number.isFinite(cal.anchor)?
    (cal.calendarAt??cal.anchor)+(s.time-cal.anchor)/(cal.pace??5):s.time;
 return f.day!==Math.floor(elapsed/180)||f.left>0;
}
export function buildingSconceWorld(b,exterior){
 const mount=buildingSconce(b,exterior);
 if(!mount)return null;
 const a=Number.isFinite(b.angle)?b.angle:(b.facing??0)*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
 return {...mount,x:b.x+mount.x*c-mount.y*s,y:b.y+mount.x*s+mount.y*c,angle:a,
  inside:exterior?null:b.id,mountedOn:b.id,floor:0};
}

const residenceFurniture=[
 [[['hearth',-.55,-.17],['table',-.03,.27],['basket',.48,-.54],['cot',-.49,.55]], [['cot',-.56,.02],['chest',.23,.04]], [['books',-.54,-.06],['table',.27,.08]]],
 [[['hearth',-.55,.30],['counter',.05,.40],['sack',-.54,-.55],['cot',.31,-.60]], [['cot',.28,.00],['chest',-.56,.05]], [['loom',-.55,.06],['stool',.22,-.07]]],
 [[['hearth',-.60,-.49],['table',.09,-.31],['logs',.28,.60],['cot',-.56,.50]], [['cot',-.53,.02],['table',.31,.04],['bowl',.31,.04,.36]], [['shelf',-.60,-.03],['counter',.24,.07]]],
 [[['hearth',-.57,.47],['seatBench',-.49,-.20],['chest',.42,.56],['cot',.39,-.57]], [['cot',.33,-.01],['books',-.57,.00]], [['lectern',-.54,.08],['chest',.35,-.05]]]
];
const campFurnishings=[['cot',-.47,.38],['sack',-.45,-.47],['chest',-.18,-.45]];

// Ten distinct floor arrangements. Each variant reserves a front-to-back
// path from the door, but moves the social, storage and sleeping areas.
const floorsGround=[
 [['hearth',-.61,-.42],['table',.05,.43],['basket',.53,-.53],['cot',-.50,.53]],
 [['hearth',-.57,.47],['counter',.04,.53],['sack',-.57,-.52],['cot',.20,-.57]],
 [['hearth',-.60,-.50],['table',.13,-.53],['logs',.48,.55],['cot',-.48,.53]],
 [['hearth',-.62,.56],['seatBench',-.31,-.39],['chest',.19,.65],['cot',.32,-.57]],
 [['hearth',-.73,-.38],['seatBench',.10,.58],['basket',.42,-.56],['cot',-.46,.54]],
 [['hearth',-.66,.53],['loom',.03,-.57],['sack',.49,.55],['cot',-.52,-.55]],
 [['hearth',-.58,.55],['seatBench',.18,-.54],['barrel',.50,.56],['cot',-.46,-.55]],
 [['hearth',-.70,.36],['table',.27,-.56],['chest',.63,.59],['cot',-.39,.57]],
 [['hearth',-.65,-.55],['shelf',.16,.56],['logs',.43,-.52],['cot',-.48,.52]],
 [['hearth',-.58,.54],['counter',.13,-.59],['barrel',.46,.56],['cot',-.51,-.60]]
];
const upperRooms=[
 [['cot',-.56,0],['chest',.26,.19],['shelf',.53,-.23]],
 [['cot',.40,.25],['chest',-.56,-.13],['loom',-.11,.22]],
 [['cot',-.52,-.13],['table',.28,.12],['bowl',.28,.12,.36]],
 [['cot',.13,-.22],['books',-.54,.12],['stool',-.32,-.27]],
 [['cot',-.57,.08],['chest',.49,-.27],['lectern',.04,.10]],
 [['cot',.42,.15],['sack',-.58,-.23],['shelf',-.07,.19]],
 [['cot',-.54,-.12],['stool',.01,.07],['counter',.46,.22]],
 [['cot',.53,-.23],['books',-.49,.14],['chest',-.06,-.23]],
 [['cot',-.48,.16],['counter',.27,-.09],['bowl',.27,-.09,.48]],
 [['cot',.51,.24],['shelf',-.55,-.12],['chest',-.07,.13]]
];
const atticRooms=[
 [['books',-.52,.12],['table',.27,-.10]], [['loom',-.51,-.09],['stool',.24,.12]],
 [['shelf',-.56,.05],['counter',.27,-.18]], [['lectern',-.52,-.10],['chest',.38,.15]],
 [['crate',-.57,-.16],['crate',.25,.20]], [['books',-.52,.12],['lectern',.49,.05]],
 [['rack',-.47,.19],['chest',.44,-.19]], [['chair',-.53,-.04],['chest',.57,.23]],
 [['loom',-.53,.18],['basket',.50,-.17]], [['lectern',-.48,-.20],['shelf',.40,.11]]
];
const expandedTentRooms=floorsGround.map((layout,i)=>{
 const cot=layout.find(q=>q[0]==='cot'),bed=[cot[0],cot[1]*.91,cot[2]*.90];
 const side=bed[2]<0?1:-1;
 return [bed,[i%2?'basket':'sack',-.52,side*(.41+(i%4)*.055)],[i%3?'chest':'stool',.30+(i%3)*.10,side*.49]];
});
export function residenceLayout(b,story,plan){
 if(b.type==='tavern')return story===0?null:[];
 if(b.roomDesign===1&&b.type==='tent')return expandedTentRooms[expandedStyleIndex(b)];
 if(b.type==='warTent'&&b.fieldBerths===4)return [['cot',-.48,-.49],['cot',-.48,.49],['cot',.48,-.49],['cot',.48,.49]];
 if(b.type==='tent'||b.type==='warTent')return campFurnishings;
 if(b.roomDesign===1&&homeTierAspect[b.type]){
  const i=expandedStyleIndex(b),level=plan?.stories??1;
  if(story===2)return atticRooms[i];
  if(story===1)return upperRooms[i];
  const layout=floorsGround[i];
  if(level===1)return layout;
  const rooms=layout.filter(r=>r[0]!=='cot');
  // Keep a ground-level bed usable by workers who do not climb stairs.
  const v=plan?.ramps[0]?.v<0?.51:-.51;
  return [...rooms,['cot',({2:-.52,5:-.50,6:.03,9:-.53})[i]??-.12,v]];
 }

 if(!plan)return null;
 const variant=plan.variant??0,layout=(residenceFurniture[variant]??residenceFurniture[0])[Math.min(2,story)];
 if(plan.stories>1&&story===0){
  const furnishing=layout.filter(a=>a[0]!=='cot');
  if(b.familyCot)furnishing.push(['cot',-.43,plan.ramps[0]?.v<0?.73:-.73]);
  return furnishing;
 }
 return layout;
}
// Normalized positions leave the center aisle and the doorway clear.
export const SCHOOL_SEATS=Object.freeze([
 [-.24,-.55],[-.24,.55],[.13,-.55],[.13,.55],
 [.50,-.55],[.50,.55]
].map(Object.freeze));
export const SCHOOL_TEACHER=Object.freeze([-.48,0]);
export function schoolRoomPoint(b,index=0){
 const point=index<0?SCHOOL_TEACHER:SCHOOL_SEATS[Math.max(0,Math.floor(index)||0)%SCHOOL_SEATS.length];
 const points=b.roomLayout===1?planPosition(b,...point):point;
 const {w,h}=architectureBounds(b),u=points[0]*w,v=points[1]*h;
 const a=Number.isFinite(b.angle)?b.angle:(b.facing??0)*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
 return {x:b.x+u*c-v*s,y:b.y+u*s+v*c};
}
// Inns have a public ground floor and a separate upper lodging floor.
 // A long stair sits along the positive local-V wall; bedroom doorways
 // open into the central hall, with no bedroom placed within the stairwell.
 export function tavernLodgingPlan(b){
  const {w,h,cut}=architectureBounds(b);
  const count=w>=2.45?4:2,left=-w*.83,right=w*.83,span=(right-left)/count,hallV=-h*.19,outer=-h+.075,parts=[],rooms=[];
  const margin=Math.min(.33,w*.13),from=w*.70,to=-w*.70;
  const ramp={from,to,v:h*.76,half:Math.min(.27,h*.19),lower:0};
  for(let i=0;i<count;i++){
   const a=left+i*span,d=a+span,u=(a+d)/2,gap=Math.min(.32,span*.31);
   for(const [u0,u1] of [[a,u-gap],[u+gap,d]])if(u1-u0>.015)parts.push({u0,v0:hallV,u1,v1:hallV});
   if(i>0)parts.push({u0:a,v0:outer,u1:a,v1:hallV});
   rooms.push({id:'default:tavern:room:'+i+':cot',index:i,u,v:-h*.66,left:a,right:d,hallV,gap});
  }
  // The two outside bedroom boundaries also terminate at exterior walls.
  for(const u of [left,right])parts.push({u0:u,v0:outer,u1:u,v1:hallV});
  return {variant:0,stories:2,ramps:[ramp],screen:null,tavernRooms:rooms,partitions:[{floor:1,segments:parts}],hallV,landing:margin};
 }
 export const TAVERN_COTS=Object.freeze([[-.70,.58],[-.70,-.58],[-.30,.63],[-.30,-.64]].map(Object.freeze));
export function architectureBed(b,story,plan){
 const cot=architectureFurnishings(b,story,plan).find(row=>row.kind==='cot');
 return cot?{x:cot.x,y:cot.y,id:cot.id}:null;
}

// Furnishing locations, proportions, and height are shared between Classic and
// Relief. The door and center axis stay clear. Housing stairs have reserved
// landing strips and a separate room plan.
const furnishingSets=Object.freeze({
 warCommand:[['table',0,0],['campaignMap',0,0,.36],['stool',-.59,-.57],['chest',-.51,.60]],
 posthouse:[['counter',-.55,-.54],['ledger',-.55,-.54,.48],['shelf',-.60,.52],['table',.20,.57],['sack',.52,-.56]],
 trapperYard:[['bench',-.55,-.55],['logs',-.48,.53],['rack',.17,-.58],['crate',.33,.52]],
 gatherer:[['basket',-.67,-.48],['basket',-.40,-.55],['barrel',-.11,-.65],['shelf',-.58,.60],['bowl',.43,.66]],
 lumber:[['bench',-.52,-.57],['logs',-.58,.55],['rack',.16,-.68],['log',.41,.63]],
 mine:[['mine',-.58,.02],['cart',-.05,-.47],['ore',.42,-.58],['rack',.20,.53]],
 store:[['crate',-.61,-.57],['crate',-.50,.52],['sack',-.14,-.60],['sack',.15,-.60],['shelf',-.13,.67],['barrel',.52,.57]],
 armory:[['rack',-.63,.57],['rack',-.61,-.53],['toolrack',-.13,-.57],['chest',.42,.52],['table',.44,-.53]],
 granary:[['sack',-.59,-.52],['sack',-.58,.53],['basket',-.26,.56],['barrel',.21,.58],['shelf',.48,-.57],['crate',-.11,-.55]],
 market:[['counter',-.59,-.51],['basket',-.52,.55],['basket',-.14,.62],['sack',.13,.62],['scales',-.58,-.48,.48]],
 bank:[['counter',-.49,-.52],['scales',-.49,-.50,.48],['chest',-.60,.56],['table',.28,.59],['ledger',.29,.59,.36],['shelf',-.68,.04]],
 school:[['slate',-.79,0],['shelf',-.67,-.58],['books',-.69,.58],['desk',-.19,-.55],['desk',-.19,.55],['desk',.21,-.55],['desk',.21,.55],['seatBench',.61,-.55],['seatBench',.61,.55]],
 tavern:[['counter',.10,-.55],['barrel',.58,-.51],['hearth',-.66,0],['table',.21,.48],['seatBench',.57,.48],...TAVERN_COTS.map(([x,y])=>['cot',x,y])],
 smith:[['forge',-.57,-.49],['anvil',-.17,.47],['barrel',.45,-.56],['rack',.19,.63],['bench',-.64,.52]],
 builder:[['table',-.55,-.44],['ledger',-.55,-.44,.36],['cart',-.40,.48],['rack',.19,-.63],['crate',.28,.60]],
 barracks:[['cot',-.55,-.52],['cot',-.55,.55],['rack',.38,-.67],['chest',-.56,.03],['table',.18,.55]],
 range:[['target',-.74,-.35],['target',-.74,.35],['rack',.05,-.67],['seatBench',.30,.58],['crate',-.22,.59]],
 university:[['books',-.57,-.50],['books',-.57,.53],['lectern',-.55,0],['researchBench',.30,-.49],['ledger',.30,-.49,.36],['stool',.32,.55]],
 tower:[['chest',-.44,-.42],['rack',-.36,.50],['brazier',.21,-.47]],
 bloomery:[['kiln',-.56,-.47],['ore',-.27,.54],['brazier',.18,-.62],['barrel',.45,.52],['anvil',-.53,.52]],
 joinery:[['bench',-.55,-.56],['logs',-.61,.48],['cuttingBench',.15,-.65],['crate',.40,.50],['stool',-.06,-.49]],
 tannery:[['vat',-.52,-.41],['vat',-.50,.44],['rack',.20,.65],['bench',.19,-.53],['barrel',.50,-.49]],
 dyehouse:[['vat',-.56,-.47],['vat',-.56,.47],['loom',.07,-.59],['rack',.33,.57],['bowl',.40,-.50]],
 pottery:[['kiln',-.55,-.47],['wheel',-.34,.48],['shelf',.22,-.61],['jar',.28,.55],['jar',.50,.46]],
 glassworks:[['kiln',-.55,-.43],['bench',-.31,.53],['shelf',.25,-.57],['jar',.29,.56],['brazier',-.13,-.51]],
 gristmill:[['millstone',-.47,.03],['sack',-.11,-.54],['sack',-.17,.57],['chest',.20,-.46]],
 bakehouse:[['kiln',-.55,-.49],['table',-.27,.50],['sack',.24,-.57],['loaf',-.29,.51,.36],['shelf',.40,.58]],
 farmstead:[['crib',-.59,-.44],['sack',-.58,.56],['barrel',-.19,.53],['rack',.03,-.65],['basket',.24,.64],['bench',.36,-.50]],
 loomhouse:[['loom',-.53,-.45],['loom',-.56,.53],['sack',.17,-.59],['rack',.32,.64],['stool',.48,-.53]]
});
// Work takes place along the canvas, with the middle left open for hauling.
const campTentFixtures={
 store:[['crate',-.61,-.45],['crate',-.29,-.45],['sack',-.64,.43],['sack',-.36,.43],['shelf',.23,.45],['barrel',.23,-.45]],
 gatherer:[['shelf',-.56,-.44],['barrel',-.20,-.44],['basket',.15,-.44],['basket',-.52,.46],['bowl',.02,.44]],
 lumber:[['bench',-.51,-.46],['rack',-.07,-.46],['logs',-.48,.46],['log',.08,.43]],
 barracks:[['table',-.56,-.49],['shelf',.00,-.49],['rack',.36,-.48],['chest',-.55,.45],['seatBench',-.08,.45]],
 market:[['counter',-.43,-.43],['scales',-.43,-.43,.48],['basket',.08,-.48],['sack',-.55,.45],['crate',-.12,.45]]
};
const furnitureArt={
 basket:[.24,.22,.18,'#ad8b53','#c5a668'],barrel:[.25,.25,.32,'#826144','#b4966f'],shelf:[.49,.19,.55,'#6c513b','#c49e71'],bowl:[.22,.20,.12,'#886c5b','#ab8847'],
 noticeBoard:[.055,.72,.95,'#684631','#cdad74'],slate:[.075,.68,.96,'#7f6941','#526568'],desk:[.31,.32,.38,'#82583c','#b29760'],
 bench:[.54,.24,.34,'#886046','#c29a70'],seatBench:[.54,.24,.28,'#72513b','#bb9467'],chair:[.29,.30,.26,'#72513b','#af8255'],logs:[.50,.32,.23,'#936643','#caab70'],log:[.34,.18,.15,'#7c5b43','#b78e64'],rack:[.40,.17,.58,'#775644','#aaa095'],
 mine:[.52,.50,.11,'#2f2826','#9a8068'],cart:[.34,.21,.28,'#805e3f','#ac8863'],ore:[.24,.22,.21,'#706e75','#9f9397'],
 crate:[.30,.28,.27,'#95704d','#bd976d'],sack:[.21,.20,.27,'#b59d7b','#d6bf98'],counter:[.56,.30,.48,'#845b42','#be9163'],
 scales:[.22,.14,.22,'#716450','#d1b575'],chest:[.34,.25,.26,'#795642','#a5a09f'],table:[.43,.32,.36,'#896548','#b58d63'],ledger:[.17,.11,.032,'#e0caae','#b58568'],
 forge:[.48,.33,.55,'#66616a','#e2855d'],anvil:[.24,.22,.31,'#775940','#989ba5'],cot:[.51,.30,.21,'#84624c','#7f8574'],
 campaignMap:[.35,.25,.018,'#8c945f','#cfbd8a'],target:[.18,.21,.55,'#8b705b','#d7b471'],books:[.40,.20,.76,'#694a3e','#9c7270'],lectern:[.27,.25,.56,'#815940','#b58c62'],
 crib:[.48,.28,.43,'#90724a','#c2aa68'],stool:[.20,.18,.23,'#876448','#a88b63'],brazier:[.22,.21,.24,'#666162','#e59459'],kiln:[.43,.38,.66,'#886b60','#e18a60'],
 vat:[.41,.32,.30,'#83705d','#798b6e'],loom:[.33,.24,.64,'#79573d','#ac8895'],wheel:[.29,.26,.33,'#8f7457','#b19a87'],
 jar:[.17,.16,.30,'#a88876','#c5a49b'],millstone:[.43,.38,.26,'#888785','#aba9a3'],loaf:[.15,.09,.09,'#c09555','#d9b277']
};
Object.assign(furnitureArt,{dryingRack:[.82,.38,.76,'#8e6b48','#d9c6a3'],cuttingBench:[.49,.30,.36,'#836448','#c4a273'],researchBench:[.43,.32,.36,'#896548','#b58d63']});
furnitureArt.hearth=[.29,.24,.42,'#605457','#db8862'];
Object.assign(furnitureArt,{
 feedTrough:[.76,.40,.25,'#846648','#d6b47a'],standingTorch:[.28,.25,1.0,'#744e2f','#756055'],wallSconce:[.20,.27,.98,'#4e4b42','#887761'],
 lanternPost:[.32,.32,1.31,'#654b36','#696053'],
 handTorch:[.13,.13,.44,'#714a32','#6b574b'],lantern:[.17,.17,.24,'#534b40','#a28758']
});
// Shared authoring data: local mesh height is independent of the light radius.
export const LIGHT_FIXTURES=Object.freeze({
 standingTorch:Object.freeze({radius:5.2,height:.97,tint:[255,157,73],fuel:'wood',duration:150}),
 wallSconce:Object.freeze({radius:4.7,height:.98,tint:[255,157,73],fuel:'wood',duration:165}),
 lanternPost:Object.freeze({radius:6.6,height:1.23,tint:[255,203,115],fuel:'charcoal',duration:340})
});
export const PORTABLE_LIGHTS=Object.freeze({
 handTorch:Object.freeze({item:'furn_handTorch',radius:5.8,height:1.07,tint:[255,151,65],fuel:'wood',duration:110}),
 lantern:Object.freeze({item:'furn_lantern',radius:7.1,height:.73,tint:[255,204,117],fuel:'charcoal',duration:270})
});
const furnitureRecipes=Object.freeze({
 dryingRack:['Drying rack',{wood:3,fiber:2}],cuttingBench:['Cutting bench',{plank:2,wood:1,ore:1}],researchBench:['Research bench',{plank:3,fiber:2}],
 campaignMap:['Campaign relief map',{wood:2,fiber:1}],basket:['Wicker basket',{fiber:3}],barrel:['Coopered barrel',{wood:3}],shelf:['Wall shelf',{wood:3}],bowl:['Carved bowl',{wood:1}],
 noticeBoard:['Notice board',{wood:2,fiber:1}],slate:['Writing slate',{stone:2,wood:1}],desk:['Writing desk',{wood:4}],bench:['Workshop Table',{wood:3}],seatBench:['Sitting bench',{wood:4}],chair:['Wooden chair',{wood:3}],logs:['Stacked firewood',{wood:2}],log:['Chopping log',{wood:1}],rack:['Tool rack',{wood:3}],
 mine:['Mine grate',{wood:2,ore:1}],cart:['Workshop trolley',{wood:4}],ore:['Ore display',{ore:2}],crate:['Wooden crate',{wood:2}],sack:['Burlap sack',{fiber:3}],counter:['Shop counter',{wood:4}],
 scales:['Merchant scales',{wood:1,ore:1}],chest:['Wooden chest',{wood:3,ore:1}],table:['Wooden table',{wood:4}],ledger:['Ledger',{fiber:3}],
 forge:['Forge fixture',{stone:4,ore:2}],anvil:['Anvil fixture',{ore:3}],cot:['Cot',{wood:3,fiber:3}],target:['Practice target',{wood:2,fiber:1}],
 books:['Bookcase',{wood:3,fiber:2}],lectern:['Reading lectern',{wood:3}],crib:['Crib',{wood:3,fiber:1}],stool:['Wooden stool',{wood:2}],brazier:['Brazier',{stone:2,ore:1}],
 kiln:['Kiln fixture',{stone:4,clay:2}],vat:['Wooden vat',{wood:4}],loom:['Loom fixture',{wood:4,fiber:2}],wheel:['Potter’s wheel',{wood:3}],jar:['Clay jar',{clay:2}],millstone:['Millstone fixture',{stone:4}],
 loaf:['Display bread',{flour:1}],hearth:['Stone hearth',{stone:3}],
 feedTrough:['Livestock trough',{wood:3}],standingTorch:['Standing torch',{wood:2,stone:1,fiber:1}],wallSconce:['Wall torch sconce',{wood:1,ore:1,fiber:1}],
 lanternPost:['Roadside lantern post',{wood:4,ore:2,glass:1}],
 handTorch:['Hand torch',{wood:1,fiber:1}],lantern:['Hand lantern',{wood:1,ore:2,glass:1}]
});
// Shared recipes and real model footprints for both resident work orders
// and player-built yard equipment. The cart includes wheels and shafts.
const yardFurnitureRecipes={
 warRam:['Battering ram kit',{plank:4,ironFittings:2,wood:4},2.24,1.05,1.32],
 warCatapult:['Catapult kit',{plank:6,ironFittings:2,fiber:3},2.20,1.45,1.65],
 warTrebuchet:['Trebuchet kit',{plank:8,ironFittings:3,fiber:5,stone:4},2.35,1.65,2.15],
 musterBell:['Muster bell kit',{plank:2,ironFittings:2},.75,.55,1.15],
 handcart:['Handcart',{wood:3,fiber:1},1.94,.75,.61],
 timber:['Timber stack',{wood:2},1.18,.62,.42],
 baskets:['Gathering baskets',{wood:1,fiber:1},.89,.71,.32],
 cookware:['Outdoor cookware',{wood:1,stone:1},.84,.74,.68],
 toolrack:['Yard tool rack',{wood:2,ore:1},.89,.43,.79],
 wares:['Market wares rack',{wood:2,fiber:1},.89,.43,.89],
 ceramics:['Ceramics rack',{wood:1,stone:2},.89,.43,.89],
 firewood:['Firewood stack',{wood:1},.73,.62,.24]
};
const makeFurnishing=(item,kind,name,cost,w,d,t,ink,trim,other={})=>Object.freeze({
 item,kind,name,cost:Object.freeze(cost),price:Object.values(cost).reduce((a,n)=>a+n,2)*2,w,d,t,ink,trim,...other
});
export const YARD_FURNITURE=Object.freeze(Object.fromEntries(Object.entries(yardFurnitureRecipes).map(([kind,[name,cost,w,d,t]])=>
 [kind,makeFurnishing('furn_yard_'+kind,kind,name,cost,w,d,t,'#8d6846','#be9a60',{yardKind:kind,outdoorOnly:true})])));
export const FURNITURE_ITEMS=Object.freeze(Object.fromEntries([
 ...Object.entries(furnitureRecipes).map(([kind,[name,cost]])=>{
  const item='furn_'+kind;
  const restrictions=Object.hasOwn(PORTABLE_LIGHTS,kind)?{portableOnly:true}:kind==='wallSconce'?{wallOnly:true}:
    kind==='lanternPost'?{outdoorOnly:true,roadsideOnly:true}:['feedTrough','dryingRack'].includes(kind)?{outdoorOnly:true}:{};
  return [item,makeFurnishing(item,kind,name,cost,...furnitureArt[kind],restrictions)];
 }),
 ...Object.values(YARD_FURNITURE).map(row=>[row.item,row])
]));
export const furnitureItem=item=>typeof item==='string'&&Object.hasOwn(FURNITURE_ITEMS,item)?FURNITURE_ITEMS[item]:null;
export const lightingItem=item=>{const o=furnitureItem(item);return !!o&&(!!o.portableOnly||Object.hasOwn(LIGHT_FIXTURES,o.kind));};
export const furnitureScale=b=>{
 const {w,h}=architectureBounds(b),roomFactor=b.roomDesign===1?1.5:1;
 return Math.max(.44,Math.min(1.35,w/roomFactor,h*1.24/roomFactor));
};
export function furniturePreview(b,item,x,y,angle=0,id=null,savedScale){
 const o=furnitureItem(item);if(!o||o.portableOnly||b&&o.outdoorOnly||!b&&o.wallOnly)return null;
 const {kind,w,d,t,ink,trim,yardKind}=o,z=b?(Number.isFinite(savedScale)&&savedScale>=.44&&savedScale<=1.35?savedScale:furnitureScale(b)):1;
 return {id,item,kind,x,y,z:0,w:w*z,d:d*z,t,ink,trim,angle,...(yardKind?{yardKind}:{})};
}
// Layout favorites put the first bed either across from or parallel to the doorway.
// Additional equipment is packed around clear walking space, stairs and the screen.
const bedAnchors=[
 [[-.58,.63],[.36,-.65],[-.60,-.66],[.38,.63]],
 [[-.57,-.62],[.28,.68],[.40,-.66],[-.60,.64]],
 [[-.53,.67],[-.54,-.66],[.48,-.63],[.48,.62]],
 [[.35,-.66],[-.54,-.65],[-.60,.65],[.44,.66]],
 [[.40,.65],[.34,-.63],[-.63,.67],[-.63,-.66]]
];
// Positive local v is the seat front, independent of the room/world rotation.
export const isFurnitureSeat=kind=>['seatBench','chair','stool'].includes(kind);
export const furnitureSeatTop=f=>f.t*(f.kind==='stool'?1:1.06);
export const isWorkshopFurniture=kind=>['cot','seatBench','chair','stool','shelf','desk','rack','crate','counter','chest','table','books','lectern','crib','campaignMap','dryingRack','cuttingBench','researchBench'].includes(kind);
const starterFixtures=['cot','chest','rack'];
function orderedResidenceLots(b,kind,slot,room){
 const [u,v]=bedAnchors[roomInteriorIndex(b)][slot-1],opp=Math.sign(v)||1;
 const desired={cot:[u,v],chest:[u*.85-.10,v*.61],rack:[u*.60-.25,v*.88]}[kind];
 const out=[{x:desired[0]*room.w,y:desired[1]*room.h,angle:0}];
 for(let i=-8;i<=8;i++)for(let j=-7;j<=7;j++){
  if(j===0)continue;
  for(const angle of [0,Math.PI/2])out.push({x:room.w*i/9,y:room.h*j/8,angle});
 }
 const rank=q=>Math.hypot(q.x/room.w-desired[0],q.y/room.h-desired[1])+(Math.sign(q.y)!==opp?.16:0)+(q.angle?.05:0);
 return out.sort((a,c)=>rank(a)-rank(c));
}
function residenceFixtures(b,plan,slotFrom,slotTo,prior=[],omit={}){
 const room=architectureBounds(b),rows=[],placed=prior.filter(p=>p.z===0).slice();
 const fixed=plan?.ramps?.filter(r=>r.lower===0).map(r=>({x:(r.from+r.to)*.5,y:r.v,w:Math.abs(r.to-r.from)+.16,d:2*r.half+.15,angle:0}))??[];
 if(plan?.screen)fixed.push({x:plan.screen.u,y:(plan.screen.v0+plan.screen.v1)*.5,w:.16,d:plan.screen.v1-plan.screen.v0,angle:0});
 // The entrance is centered on the front edge. A clear central aisle in
 // the small room leaves both sides usable even when every bed is fitted.
 fixed.push({x:0,y:0,w:room.w*2,d:Math.min(.57,room.h*.64),angle:0});
 for(const kind of starterFixtures)for(let slot=slotFrom;slot<=slotTo;slot++){
  const id='default:residence:'+slot+':'+kind;
  if(omit[id]===true||prior.some(q=>q.id===id))continue;
  for(const {x,y,angle} of orderedResidenceLots(b,kind,slot,room)){
   const p=furniturePreview(b,'furn_'+kind,x,y,angle,id);
   if(!furnitureCorners(p,.028).every(([x,y])=>architectureContains(room,x,y))||
    fixed.some(q=>furnitureOverlap(q,p,.01))||placed.some(q=>furnitureOverlap(q,p,.025)))continue;
   rows.push(p);placed.push(p);break;
  }
 }
 return rows;
}
// Exact defaults can be shared across buildings with the same geometry and
// layout. Rendering and capacity checks never repeat the placement search.
const residencePlans=new Map();
function defaultResidenceFixtures(b,plan){
 const key=JSON.stringify([b.type,b.radius,b.roomDesign,roomInteriorIndex(b),plan?.ramps,plan?.screen]);
 let out=residencePlans.get(key);
 if(!out){
  out=residenceFixtures(b,plan,1,residenceCapacity(b));
  if(residencePlans.size>=128)residencePlans.delete(residencePlans.keys().next().value);
  residencePlans.set(key,out);
 }
 return out;
}
// Existing rooms keep legacy procedural defaults until a footprint upgrade.
// A saved defaults array, including an empty one for new residences, is
// authoritative across saves. It never spawns a second set for a new type.
// Fill free space around the tavern's actual tables. Keep beds, counter,
 // notice board and existing player furniture in place. Stable fixture IDs
 // honor removed furnishings and support seat leases across save/reload.
const tavernDiningCache=new Map();
function tavernDiningFixtures(b,rows,overrides,plan){
 const bounds=architectureBounds(b),scale=furnitureScale(b);
 const cacheKey=JSON.stringify([bounds,scale,plan?.screen,plan?.ramps,rows.map(f=>[f.id,f.kind,f.x,f.y,f.angle,f.w,f.d,f.z]),overrides.removed]);
 if(tavernDiningCache.has(cacheKey))return tavernDiningCache.get(cacheKey);
 const working=rows.slice(),added=[],exists=id=>working.some(f=>f.id===id),removed=id=>overrides.removed?.[id]===true;
 const corners=f=>furnitureCorners(f,.035);
 const fits=(f,obstacles)=>f&&corners(f).every(([x,y])=>architectureContains(bounds,x,y))&&
  !(f.x>bounds.w*.40&&Math.abs(f.y)<bounds.gap+.23)&&
  !obstacles.some(q=>q.z<.05&&furnitureOverlap(q,f,.025))&&
  !(plan?.screen&&Math.abs(f.x-plan.screen.u)<f.w*.5+.12&&f.y+f.d*.5>plan.screen.v0&&f.y-f.d*.5<plan.screen.v1)&&
  !(plan?.ramps??[]).some(r=>r.lower===0&&Math.abs(f.y-r.v)<r.half+f.d*.5+.09);
 function chairs(table,obstacles){
  const result=[],a=table.angle??0,c=Math.cos(a),s=Math.sin(a);
  for(let j=0;j<4;j++){
   const id='default:tavern:dining:'+table.id+':'+j;
   if(removed(id)||exists(id))continue;
   const turn=j*Math.PI/2;
   for(const chairScale of [...new Set([scale,Math.min(scale,1.0),Math.min(scale,.85)])]){
    const offset=(j%2?table.d:table.w)*.5+.15*chairScale+.075;
    const u=Math.cos(turn)*offset,v=Math.sin(turn)*offset;
    const seat=furniturePreview(b,'furn_chair',table.x+u*c-v*s,table.y+u*s+v*c,a+turn+Math.PI*.5,id,chairScale);
    if(fits(seat,[...obstacles,...result])){result.push({...seat,tavernTable:table.id});break;}
   }
  }
  return result;
 }
 const tables=working.filter(f=>f.kind==='table'&&f.z<.05);
 for(const table of tables){const seats=chairs(table,working);added.push(...seats);working.push(...seats);}
 const target=bounds.w>=2.45?3:2;
 for(let i=tables.length;i<target;i++){
  const id=i===1?'default:tavern:dining:table':'default:tavern:dining:table:'+i;
  if(removed(id)||exists(id))continue;
  let best=null;
  for(const u of [.48,.26,.64,-.08,-.31,-.55,-.68,-.4])for(const v of [-.57,.57,-.12,.12,-.33,.30]){
   const table=furniturePreview(b,'furn_table',u*bounds.w,v*bounds.h,0,id,scale);
   if(!fits(table,working))continue;
   const seats=chairs(table,[...working,table]);
   if(seats.length>=2&&(!best||seats.length>best.seats.length))best={table,seats};
  }
  if(best){added.push(best.table,...best.seats);working.push(best.table,...best.seats);}
 }
 if(tavernDiningCache.size>=128)tavernDiningCache.delete(tavernDiningCache.keys().next().value);
 tavernDiningCache.set(cacheKey,added);return added;
}
export function architectureFurnishings(b,story=0,plan=null){
 const defaults=b.furniture?.defaults,overrides=b.furniture??{},rows=[],camp=campTentProfile(b);
 if(b.type==='tavern')plan??=tavernLodgingPlan(b);
 const addDefault=prop=>{
  rows.push({...prop,z:prop.z>0&&!rows.some(q=>q.z===0&&furnitureOverlap(prop,q))?0:prop.z});
 };
 if(Array.isArray(defaults)){
  for(const entry of defaults){
   if(!entry||entry.floor!==story||overrides.removed?.[entry.id]===true||b.type==='tavern'&&story===0&&entry.item==='furn_cot')continue;
   const prop=furniturePreview(b,entry.item,entry.x,entry.y,entry.angle,entry.id,entry.scale);
   if(prop)addDefault({...prop,z:entry.z??0});
  }
 }else if(camp?.kind==='home'){
  if(story===0){
   const {w,h}=architectureBounds(b),slots=camp.capacity===6?[-.58,0,.58]:[-.49,.45];
   // The two bedsides leave a central aisle aligned with the canvas entry.
   for(let row=0;row<2;row++)for(let i=0;i<slots.length;i++){
    const id='default:camp-bed:'+(row*slots.length+i);
    if(overrides.removed?.[id]!==true)addDefault(furniturePreview(b,'furn_cot',slots[i]*w,(row===0?-1:1)*.52*h,0,id,camp.race==='Orc'?.94:.73));
   }
  }
 }else if(camp?.kind==='business'){
  if(story===0){
   const {w,h}=architectureBounds(b),layout=campTentFixtures[b.type],flip=camp.variant%2?-1:1;
   for(let i=0;i<layout.length;i++){
    const [kind,u,v,z=0]=layout[i],id='default:camp-work:'+b.type+':'+i;
    if(overrides.removed?.[id]===true)continue;
    const prop=furniturePreview(b,'furn_'+kind,u*w,v*h*flip,0,id,.98);
    addDefault({...prop,z});
   }
  }
 }else if(b.roomLayout===1&&story===0&&residenceCapacity(b)){
  for(const prop of defaultResidenceFixtures(b,plan))if(overrides.removed?.[prop.id]!==true)addDefault(prop);
 }else{
  const {w,h}=architectureBounds(b),layout=residenceLayout(b,story,plan)??furnishingSets[b.type]??[];
  const flight=plan?.ramps?.filter(r=>r.lower===story||r.lower+1===story)??[];
  for(let i=0;i<layout.length;i++){
   const [kind,rawU,rawV,z=0]=layout[i],id='default:'+b.type+':'+story+':'+i;
   if(b.type==='tavern'&&story===0&&kind==='cot')continue;
   if(b.roomLayout===1&&residenceCapacity(b)&&kind==='cot'||overrides.removed?.[id]===true)continue;
   const [u,v]=b.roomLayout===1&&b.type!=='tavern'?planPosition(b,rawU,rawV):[rawU,rawV];
   const prop=furniturePreview(b,'furn_'+kind,u*w,v*h,0,id);
   if(!prop||flight.some(r=>Math.abs(prop.y-r.v)<r.half+prop.d*.5+.06))continue;
   addDefault({...prop,z});
  }
 }
 for(const entry of overrides.placed??[]){
  if(entry.floor!==story)continue;
  const prop=furniturePreview(b,entry.item,entry.x,entry.y,entry.angle,entry.id,entry.scale);
  if(prop)rows.push({...prop,z:Number.isFinite(entry.z)&&entry.z>=0&&entry.z<=8?entry.z:0,supportId:entry.supportId??null});
 }
 // Stable wall notice board identity, including older saved taverns. Never
 // shift prior fixture IDs; a legitimately removed board stays removed.
 if(b.type==='tavern'&&story===0&&!rows.some(p=>p.kind==='noticeBoard')&&overrides.removed?.['default:tavern:notice']!==true){
  const {w,h}=architectureBounds(b),prop=furniturePreview(b,'furn_noticeBoard',-w*.79,h*.25,0,'default:tavern:notice');
  if(prop)addDefault(prop);
 }
 if(b.type==='tavern'&&story===0)rows.push(...tavernDiningFixtures(b,rows,overrides,plan));
 if(b.type==='tavern'&&story===1){
  for(const room of plan.tavernRooms??[]){
   if(overrides.removed?.[room.id]===true||rows.some(p=>p.id===room.id))continue;
   const scale=Math.min(furnitureScale(b),Math.max(.44,(room.right-room.left-.18)/.51));
   const cot=furniturePreview(b,'furn_cot',room.u,room.v,0,room.id,scale);
   if(cot&&!rows.some(q=>q.z<.05&&furnitureOverlap(q,cot,.01)))addDefault(cot);
   // A bedside supply chest and a small stool in each suite. Both positions
   // are chosen inside the room, never across the centered doorway.
   const bounds=architectureBounds(b),span=room.right-room.left;
   for(const [kind,du,v,k] of [['chest',-.29,room.hallV-(room.hallV-room.v)*.48,.51],['stool',.30,room.hallV-(room.hallV-room.v)*.48,.46]]){
    const id=room.id.replace(':cot',':'+kind),prop=furniturePreview(b,'furn_'+kind,room.u+span*du,Math.max(-bounds.h+.17,v),0,id,Math.min(scale,k));
    if(prop&&!rows.some(q=>q.id===id||q.z<.05&&furnitureOverlap(q,prop,.012)))addDefault(prop);
    else if(kind==='chest'&&!rows.some(q=>q.id===id)){
     // Compact rooms use a wall-mounted supply shelf at the bed head.
     const chest=furniturePreview(b,'furn_chest',room.u,Math.max(-bounds.h+.17,room.v-.32),0,id,.42);
     if(chest)addDefault({...chest,z:.28});
    }
   }

  }
 }
 return rows;
}

export function preserveResidenceFurnishings(b,plan){
 const scale=furnitureScale(b),overrides=b.furniture??={};
 if(!Array.isArray(overrides.defaults)){
  const defaults=[];
  for(let floor=0;floor<(plan?.stories??1);floor++){
   for(const {id,item,x,y,angle,z} of architectureFurnishings(b,floor,plan)){
    if(id.startsWith('default:'))defaults.push({id,item,x,y,angle,z,floor,scale:id.startsWith('default:camp-bed:')?(campTentProfile(b)?.race==='Orc'?.94:.73):id.startsWith('default:camp-work:')?.98:scale});
   }
  }
  overrides.defaults=defaults;
 }
 // Deliberately preserve the old placed object’s dimensions as well as its
 // exact flooring, local coordinates, rotation, and fixture-state key.
 for(const item of overrides.placed??[])item.scale??=scale;
}
// Preserve all occupied fixture positions on upgrades, and use empty space
// for the new plan. Keep its added defaults addressable so packing a chair
// does not cause a future upgrade to restore that chair.
export function refreshRoomFurnishings(b,plan,{fromType=b.type,level=1}={}){
 if(b.claimedBy!=null||b.reservedHome!=null||campTentProfile(b))return false;
 const store=b.furniture??={};if(!Array.isArray(store.defaults))return false;
 const floors=plan?.stories??1,scale=furnitureScale(b);
 const capacity=residenceCapacity(b);
 if(capacity){
  // Each step on the housing tree adds another resident's set when furnishings fit.
  const oldCapacity=residenceCapacity({type:fromType});
  if(fromType===b.type&&store.defaults.length!==0)return false;
  const prior=architectureFurnishings(b,0,plan),first=store.defaults.length?oldCapacity+1:1;
  for(const {id,item,x,y,z,angle} of residenceFixtures(b,plan,first,capacity,prior,store.removed))
   store.defaults.push({id,item,x,y,z,angle,floor:0,scale});
  b.furnishingRevision=(b.furnishingRevision??0)+1;
  return true;
 }
 const shadow={...b,furniture:undefined},room=architectureBounds(b);
 for(let floor=0;floor<floors;floor++){
  const generated=architectureFurnishings(shadow,floor,plan),placed=architectureFurnishings(b,floor,plan);
  const additions=fromType!==b.type||level===1?generated:[...generated.filter(q=>q.z===0&&q.kind!=='cot').slice(-2),...[
   ['chest',-.24,.25],['stool',.32,-.27],['shelf',-.66,.15],['basket',.47,.49]
  ].slice(level===2?0:2,level===2?2:4).map(([kind,u,v],i)=>furniturePreview(b,'furn_'+kind,u*room.w,v*room.h,0,'supplement:'+i)).filter(Boolean)];
  const flights=plan?.ramps.filter(q=>q.lower===floor||q.lower+1===floor)??[];
  const hasBaseCot=placed.some(q=>q.kind==='cot');
  for(const prop of additions){
   if(hasBaseCot&&prop.kind==='cot'||prop.z>0)continue;
   const id='refresh:'+b.type+':'+level+':'+floor+':'+prop.id;
   if(store.defaults.some(q=>q.id===id)||store.removed?.[id])continue;
   if(!furnitureCorners(prop,.045).every(([x,y])=>architectureContains(room,x,y)))continue;
   if(flights.some(q=>Math.abs(prop.y-q.v)<q.half+prop.d*.50+.07))continue;
   if(plan?.screen&&Math.abs(prop.x-plan.screen.u)<.10+prop.w*.5&&prop.y+prop.d*.5>plan.screen.v0&&prop.y-prop.d*.5<plan.screen.v1)continue;
   if(placed.some(q=>!q.z&&furnitureOverlap(q,prop,.06)))continue;
   const {item,x,y,angle,z=0}=prop;
   store.defaults.push({id,item,x,y,angle,z,floor,scale});placed.push({...prop,z});
  }
 }
 b.furnishingRevision=(b.furnishingRevision??0)+1;
 return true;
}
export function furnitureCorners(o,pad=0){
 const c=Math.cos(o.angle??0),s=Math.sin(o.angle??0),w=o.w*.5+pad,d=o.d*.5+pad;
 return [[-w,-d],[w,-d],[w,d],[-w,d]].map(([x,y])=>[o.x+x*c-y*s,o.y+x*s+y*c]);
}
export function furnitureContains(o,x,y,pad=0){
 const c=Math.cos(o.angle??0),s=Math.sin(o.angle??0),a=x-o.x,b=y-o.y;
 return Math.abs(a*c+b*s)<=o.w*.5+pad&&Math.abs(b*c-a*s)<=o.d*.5+pad;
}
export function furnitureOverlap(a,b,pad=0){
 const left=furnitureCorners(a,pad),right=furnitureCorners(b);
 for(const q of [a,b]){
  const c=Math.cos(q.angle??0),s=Math.sin(q.angle??0);
  for(const [x,y] of [[c,s],[-s,c]]){
   const i=left.map(([u,v])=>u*x+v*y),j=right.map(([u,v])=>u*x+v*y);
   if(Math.max(...i)<=Math.min(...j)+1e-8||Math.max(...j)<=Math.min(...i)+1e-8)return false;
  }
 }
 return true;
}


// The same boxes used to draw the furniture are the narrow-phase solids.
// Keeping them together means feet and open shelves can't claim empty air.
function furnitureTorchParts(box,x,y,z,w,d,t,warm=false){
 box(x,y,z,w*.33,d*.35,t*.89,'#75513a');
 box(x,y,z+t*.77,w*.62,d*.66,t*.14,'#82705f',Math.PI/4);
 box(x,y,z+t*.88,w*.65,d*.67,t*.11,warm?'#f8ae59':'#382b27',Math.PI/4);
}
function furnitureLanternParts(box,x,y,z,w,d,t,warm=false){
 const iron='#554d42',glass=warm?'#ffe2a0':'#6f817a';
 box(x,y,z,w,d,t*.16,iron,Math.PI/4);
 box(x,y,z+t*.16,w*.63,d*.63,t*.64,glass,Math.PI/4);
 for(const a of [-1,1])for(const b of [-1,1])
  box(x+a*w*.32,y+b*d*.32,z+t*.10,w*.16,d*.16,t*.71,iron);
 box(x,y,z+t*.80,w,d,t*.13,iron,Math.PI/4);
 box(x,y,z+t*.93,w*.66,d*.66,t*.16,'#7a664c',Math.PI/4);
}
// Only physically posted open copies count. Hosted clients use the same
// local board projection as the notice interface, never private world events.
export function noticePosterStages(b,projection=null){
 if(b?.type!=='tavern'||b.hp<=0)return [];
 const rows=projection?.inn===b.id?projection.board:Object.values(b.adventureBoard??{});
 return (Array.isArray(rows)?rows:[]).filter(n=>n?.status==='open')
  .map(n=>Math.max(1,Math.min(4,Math.round(Number(n.stage)||1)))).sort((a,b)=>b-a);
}
// Normalized positions on the physical wooden panel: each open notice
// has exactly one separate parchment. Grow the grid, not the fixture.
export function noticePosterLayout(stages){
 const count=stages?.length??0;if(!count)return [];
 const columns=Math.min(count,Math.max(1,Math.ceil(Math.sqrt(count*1.25)))),rows=Math.ceil(count/columns);
 const sw=.83/columns,sh=.88/rows,w=Math.min(.31,sw*.85,sh*1.05),h=Math.min(.59,sh*.86,w*1.45);
 const inks=['#e9d6ad','#eddfbc','#e5d0a1','#f2e1b8'],seals=['#86734b','#896340','#a34e32','#903a30'];
 return stages.map((stage,i)=>{
  const row=Math.floor(i/columns),n=Math.min(columns,count-row*columns),col=i%columns;
  return {u:(col-(n-1)/2)*sw,v:.5+(rows-1-2*row)*sh/2,w,h,paper:inks[i%inks.length],seal:seals[stage-1]};
 });
}
export function drawNoticePosterParts(box,o,stages){
 const {x,y,w,d,t}=o,z=o.z??0;
 for(const p of noticePosterLayout(stages)){
  const v=y+p.u*d,h=z+.35+(p.v-p.h/2)*t*.54,pw=p.w*d,ph=p.h*t*.54,face=x+w*.52+.019;
  // Thin, pinned parchment with a heading, writing and severity wax seal.
  box(face,v,h,.010,pw,ph,p.paper);
  box(face+.008,v,h+ph*.69,.004,pw*.72,ph*.075,'#56422c');
  box(face+.008,v-pw*.07,h+ph*.50,.004,pw*.57,ph*.045,'#81684a');
  box(face+.008,v-pw*.10,h+ph*.36,.004,pw*.50,ph*.04,'#81684a');
  box(face+.009,v+pw*.26,h+ph*.13,.005,pw*.15,ph*.11,p.seal);
 }
}
export function drawFurnitureParts(box,o,shade=(ink)=>ink){
 const {x,y,w,d,t,ink,trim,kind}=o,z=o.z??0;
 const support=(...args)=>box(...args,0,true);
 if(kind==='feedTrough'){
  for(const dx of [-1,1])for(const dy of [-1,1])box(x+dx*w*.34,y+dy*d*.32,z,w*.12,d*.20,t*.50,ink);
  box(x,y,z+t*.40,w,d,t*.16,ink);
  for(const sign of [-1,1]){box(x,y+sign*d*.43,z+t*.5,w,d*.14,t*.44,trim);box(x+sign*w*.44,y,z+t*.5,w*.12,d*.78,t*.44,trim);}
 }else if(kind==='standingTorch'){
  box(x,y,z,w,d,.085,'#6a645b',Math.PI/4);
  furnitureTorchParts(box,x,y,z+.055,w,d,t*.96);
 }else if(kind==='wallSconce'){
  box(x-w*.70,y,z+.66,w*.35,d,.21,'#5b554a');
  box(x-w*.36,y,z+.73,w*.84,d*.22,.072,trim);
  box(x,y,z+.74,w*.44,d*.43,.19,ink);
  box(x,y,z+.90,w*.67,d*.64,.075,'#817164',Math.PI/4);
  box(x,y,z+.95,w*.51,d*.50,.041,'#332924',Math.PI/4);
 }else if(kind==='lanternPost'){
  box(x,y,z,w,d,.10,'#6b6355',Math.PI/4);
  box(x,y,z+.09,w*.28,d*.26,1.12,ink);
  box(x,y,z+.97,w*.56,d*.56,.062,trim,Math.PI/4);
  furnitureLanternParts(box,x,y,z+1.02,w*.91,d*.91,.253);
 }else if(['vat','millstone','jar','wheel','barrel','basket','sack','bowl','brazier','kiln'].includes(kind)){
  // Build faceted contents in the building's local frame; the darker mouth
  // of a vat and the rim of a millstone are visible from either camera.
  const top=t*(kind==='sack'?.78:kind==='kiln'?.73:1);
  box(x,y,z,w*.68,d,t*.65,ink);box(x,y,z,w,d*.68,t*.65,ink);
  box(x,y,z+t*.61,w*.77,d*.77,Math.max(.028,top-t*.60),shade(ink,.08),Math.PI/4);
  box(x,y,z+top*.90,w*.64,d*.64,.033,trim,Math.PI/4);
  if(kind==='kiln')box(x+w*.14,y,z+.085,w*.80,d*.41,.14,'#3a2d2c');
 }else if(kind==='noticeBoard'){
  box(x,y,z+.30,w,d,t*.65,ink);
  box(x+w*.52,y,z+.35,.018,d*.87,t*.54,trim);
  // The permanent fixture is bare wood. Posters are a separate, visual-only
  // overlay of the actual posted notice copies, never solid furniture.
  for(let i=1;i<4;i++)box(x+w*.64,y,z+.35+t*.54*i/4,.006,d*.85,.006,'#9e774c');
 }else if(kind==='slate'){
  box(x,y,z+.17,w,d,t*.83,ink);
  box(x+w*.52,y,z+.27,.027,d*.88,t*.63,trim);
  box(x+w*.59,y,z+.29,.039,d*.84,.05,'#b69763');
  for(let i=0;i<3;i++)box(x+w*.70,y+d*(i-1)*.20,z+t*(.62+(i%2)*.10),.014,d*.14,.019,'#d9d0ac');
 }else if(kind==='dryingRack'){
  for(const a of [-1,1])for(const b of [-1,1])box(x+a*w*.43,y+b*d*.38,z,.052,.052,t,ink);
  for(const a of [-1,1])box(x,y+a*d*.39,z+t*.92,w,.05,.045,trim);
  for(let i=0;i<7;i++)box(x+(i-3)*w*.12,y,z+t*.92,.036,d*.83,.035,ink);
  box(x-w*.20,y,z+t*.89,w*.22,d*.71,.025,'#d5c7a4');
 }else if(['table','bench','counter','cot','anvil','lectern','desk','seatBench','chair','stool','cuttingBench','researchBench'].includes(kind)){
  const foot=Math.min(.075,w*.22,d*.24);
  for(const a of [-1,1])for(const b of [-1,1])box(x+a*w*.32,y+b*d*.32,z,foot,foot,t*.78,ink);
  const lid=['table','bench','counter','desk','lectern','seatBench','chair','stool','cuttingBench','researchBench'].includes(kind)?support:box;
  lid(x,y,z+t*.72,w,d,t*.22,ink);
  lid(x,y,z+t*.94,w*.94,d*.91,Math.max(.028,t*.12),trim);
  if(kind==='seatBench'||kind==='chair'){
   const back=-d*.40;
   for(const i of [-1,1])box(x+i*w*.36,y+back,z+t*.90,.041,.041,t*.81,ink);
   box(x,y+back,z+t*1.34,w*.91,.037,t*.31,trim);
  }
  if(kind==='cot')box(x-w*.29,y,z+t,Math.max(.04,w*.24),d*.68,.067,'#d9c9aa');
  if(kind==='counter')box(x+w*.13,y,z,w*.69,d*.82,t*.67,shade(ink,-.15));
  if(kind==='cuttingBench'){box(x,y,z+t*1.06,w*.72,d*.64,.016,'#d9c7a5');box(x+w*.24,y,z+t*1.08,w*.035,d*.70,.034,'#92999e');}
  if(kind==='researchBench'){box(x-w*.16,y,z+t*1.06,w*.33,d*.44,.025,'#ead9ab');box(x+w*.26,y+d*.16,z+t*1.05,.048,.048,.065,'#514b60');}
  if(kind==='anvil')box(x,y,z+t*1.03,w*1.11,d*.56,.088,'#828b91');
 }else if(kind==='rack'||kind==='loom'||kind==='shelf'||kind==='books'){
  for(const a of [-1,1])box(x+a*w*.41,y,z,.036,d*.70,t,ink);
  for(let i=0;i<3;i++)(kind==='shelf'||kind==='books'||kind==='rack'?support:box)(x,y,z+.08+i*(t*.36),w,d*.95,.046,trim);
  for(let i=0;i<3;i++)box(x+(i-1)*w*.23,y,z+.128,w*.13,d*.61,t*.18,shade(ink,(i-1)*.32));
 }else{
  box(x,y,z,w,d,t,ink);
  const lid=['crate','stool'].includes(kind)?support:box;
  lid(x,y,z+t*.77,w*.90,d*.91,Math.max(.025,t*.23),trim);
  if(kind==='hearth'||kind==='forge'||kind==='mine'){
   box(x+w*.32,y,z+.035,w*.42,d*.73,Math.max(.041,t*.35),'#453739');
   for(const i of [-1,1])box(x-w*.09,y+i*d*.44,z,w*.78,d*.14,t*.82,shade(ink,.15));
  }
 }
}
// Static yard props use their modeled timber parts. Turned pots, wheels and
// moving equipment keep an enclosing collision box; they are not shelves.
function furnitureYardParts(box,o){
 const {kind,w,d,t}=o;
 const part=(x,y,z,w,d,h,angle=0,support=false)=>box(o.x+x,o.y+y,(o.z??0)+z,w,d,h,'',angle,support);
 const vessel=(x,y,z,r,tall=true)=>part(x,y,z,r*2,r*2,r*(tall?.79:.31));
 if(kind==='cookware'){
  for(const x of [-.29,.29])for(const y of [-.12,.12])part(x,y,0,.073,.070,.36);
  part(0,0,.343,.79,.41,.058,0,true);
  vessel(-.22,0,.401,.155);vessel(.15,.01,.401,.134,false);part(.30,.015,.429,.22,.045,.023);
  vessel(.23,-.26,0,.155);return;
 }
 if(['toolrack','wares','ceramics'].includes(kind)){
  for(const x of [-.36,.36])for(const y of [-.14,.14])part(x,y,0,.07,.068,.76);
  for(const z of [.18,.44,.68])part(0,0,z,.85,.38,.048,0,true);
  if(kind==='toolrack'){
   for(const x of [-.25,0,.23]){part(x,.03,.489,.028,.04,.259,.1);part(x,.03,.708,.11,.054,.065,.16);}
   part(-.18,0,.228,.32,.27,.147);vessel(.24,.07,.487,.105,false);return;
  }
  for(const q of [[-.22,0,.228,.127],[.20,.02,.228,.113],[-.25,.03,.488,.107],[.025,0,.488,.092],[.26,.02,.488,.104],[-.14,.02,.728,.12]])vessel(...q);
  return;
 }
 if(kind==='baskets'){
  vessel(-.23,-.14,0,.215);vessel(.24,.08,0,.164);vessel(.05,.27,0,.143);part(.24,.08,.129,.23,.034,.025);return;
 }
 if(kind==='timber'||kind==='firewood'){
  const length=kind==='timber'?1.04:.61,count=kind==='timber'?5:3;
  part(0,0,.025,length*1.1,.58,.072);
  for(let i=0;i<count;i++){
   const y=(i%3-1)*.161,z=i>2?.234:.096;
   part((i%2)*.07-.03,y,z,length-i*.036,.141,.127,i%2?.08:-.05);
   part((length-i*.036)*.5+(i%2)*.07-.026,y,(i>2?.19:.04)+.055,.021,.116,.101);
  }
  return;
 }
 part(0,0,0,w,d,t);
}
export function furnitureSolidParts(o){
 if(!o||![o.x,o.y,o.w,o.d,o.t,o.z??0,o.angle??0].every(Number.isFinite))return [];
 const result=[],a=o.angle??0,c=Math.cos(a),s=Math.sin(a);
 const part=(x,y,z,w,d,h,_ink,angle=0,support=false)=>{
  const u=x-o.x,v=y-o.y;
  result.push({x:o.x+u*c-v*s,y:o.y+u*s+v*c,z,w,d,h,angle:a+angle,support});
 };
 if(o.yardKind||Object.hasOwn(YARD_FURNITURE,o.kind))furnitureYardParts(part,o);
 else drawFurnitureParts(part,o);
 return result;
}
export function furnitureSurfaces(o){
 return furnitureSolidParts(o).filter(p=>p.support);
}
export function furnitureSolidsOverlap(lhs,rhs){
 for(const a of lhs)for(const b of rhs){
  if(a.z+a.h<=b.z+1e-8||b.z+b.h<=a.z+1e-8)continue;
  if(furnitureOverlap(a,b))return true;
 }
 return false;
}
