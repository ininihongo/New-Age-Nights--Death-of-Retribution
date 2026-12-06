/* Site styles are original interpretations of medieval building types. The
 * shape is in each building's local frame: +X is always the door approach.
 * Beveled foundations change the actual room walls, not the lot/setback. */
const architectureStyles=Object.freeze({
 flag:['Claim flag','banner',0,'#806144','#aa7256'],
 tent:['Tent','canvas',0,'#a68562','#ccb78e'],
 warTent:['War tent','canvas',0,'#807053','#ad9b75'],
 warCommand:['Command tent','canvas',0,'#80664c','#817f62'],
 trapperYard:['Trappers yard','shed',.16,'#907352','#775843'],
 hovel:['Hovel','thatch',0,'#be9c72','#a4874f'],
 house:['House','gable',0,'#d2b897','#9e5848'],
 home:['Home','jetty',0,'#c8ac85','#854941'],
 gatherer:['Gatherer','shed',.25,'#baaa7a','#86845b'],
 well:['Well','open',0,'#aaa490','#5b8891'],
 lumber:['Lumberyard','shed',0,'#a17751','#966440'],
 mine:['Mineshaft','turf',.38,'#827a71','#6a734e'],
 store:['Storehouse','barn',0,'#b0946a','#7e7955'],
 market:['Market','pavilion',.36,'#cbad8b','#b17250'],
 bank:['Bank','buttress',.29,'#a6a192','#876f56'],
 tavern:['Tavern','hall',.16,'#c49a70','#874931'],
 school:['School','schoolbell',.16,'#c6aa78','#42625d'],
 smith:['Blacksmith','forge',.19,'#9b8a79','#645866'],
 builder:['Construction Hut','shed',.16,'#aa8b64','#746244'],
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
export function architectureStyle(b,plan){
 const [name,roof,bevel,wall,tiles]=architectureStyles[b.type]??architectureGenericStyle;
 if(b.type==='hovel'){
  const n=plan?.variant??0;
  return {name,roof:['thatch','cruck','turf','lean'][n]??roof,bevel,wall,tiles};
 }
 if(b.type==='house'){
  const n=plan?.variant??0;
  return {name,roof:['gable','jetty','thatch','hall'][n]??roof,bevel,wall,tiles};
 }
 if(b.type==='home'){
  const n=plan?.variant??0;
  return {name,roof:['jetty','clerestory','hall','buttress'][n]??roof,bevel,wall,tiles};
 }
 return {name,roof,bevel,wall,tiles};
}
export function architectureBounds(b){
 const radius=b.radius??.85,cut=architectureStyles[b.type]?.[2]??0;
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
export function entranceSign(b){
 if(b?.type==='well')return null;
 const style=architectureStyles[b.type];
 if(b.hp<=0||b.buried||b.noSign||b.type==='flag'||!style)return null;
 const label=style[0],a=Number.isFinite(b.angle)?b.angle:(b.facing??0)*Math.PI/2;
 const {w,h,cut}=architectureBounds(b),u=w+.12,v=Math.min(h*(1-cut)-.095,.51);
 return {label,u,v,x:b.x+u*Math.cos(a)-v*Math.sin(a),y:b.y+u*Math.sin(a)+v*Math.cos(a),
  z:b.type==='tent'||b.type==='warTent'?.84:1.28,width:Math.max(.38,Math.min(.66,label.length*.053))};
}

const residenceFurniture=[
 [[['hearth',-.55,-.17],['table',-.03,.27],['basket',.48,-.54],['cot',-.49,.55]], [['cot',-.56,.02],['chest',.23,.04]], [['books',-.54,-.06],['table',.27,.08]]],
 [[['hearth',-.55,.30],['counter',.05,.40],['sack',-.54,-.55],['cot',.31,-.60]], [['cot',.28,.00],['chest',-.56,.05]], [['loom',-.55,.06],['stool',.22,-.07]]],
 [[['hearth',-.60,-.49],['table',.09,-.31],['logs',.28,.60],['cot',-.56,.50]], [['cot',-.53,.02],['table',.31,.04],['bowl',.31,.04,.36]], [['shelf',-.60,-.03],['counter',.24,.07]]],
 [[['hearth',-.57,.47],['bench',-.49,-.20],['chest',.42,.56],['cot',.39,-.57]], [['cot',.33,-.01],['books',-.57,.00]], [['lectern',-.54,.08],['chest',.35,-.05]]]
];
const campFurnishings=[['cot',-.47,.38],['sack',-.45,-.47],['chest',-.18,-.45]];

export function residenceLayout(b,story,plan){
 if(b.type==='tent'||b.type==='warTent')return campFurnishings;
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
 const points=index<0?SCHOOL_TEACHER:SCHOOL_SEATS[Math.max(0,Math.floor(index)||0)%SCHOOL_SEATS.length];
 const {w,h}=architectureBounds(b),u=points[0]*w,v=points[1]*h;
 const a=Number.isFinite(b.angle)?b.angle:(b.facing??0)*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
 return {x:b.x+u*c-v*s,y:b.y+u*s+v*c};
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
 trapperYard:[['bench',-.55,-.55],['logs',-.48,.53],['rack',.17,-.58],['crate',.33,.52]],
 gatherer:[['basket',-.67,-.48],['basket',-.40,-.55],['barrel',-.11,-.65],['shelf',-.58,.60],['bowl',.43,.66]],
 lumber:[['bench',-.52,-.57],['logs',-.58,.55],['rack',.16,-.68],['log',.41,.63]],
 mine:[['mine',-.58,.02],['cart',-.05,-.47],['ore',.42,-.58],['rack',.20,.53]],
 store:[['crate',-.61,-.57],['crate',-.50,.52],['sack',-.14,-.60],['sack',.15,-.60],['shelf',-.13,.67],['barrel',.52,.57]],
 market:[['counter',-.59,-.51],['basket',-.52,.55],['basket',-.14,.62],['sack',.13,.62],['scales',-.58,-.48,.48]],
 bank:[['counter',-.49,-.52],['scales',-.49,-.50,.48],['chest',-.60,.56],['table',.28,.59],['ledger',.29,.59,.36],['shelf',-.68,.04]],
 school:[['slate',-.79,0],['shelf',-.67,-.58],['books',-.69,.58],['desk',-.19,-.55],['desk',-.19,.55],['desk',.21,-.55],['desk',.21,.55],['bench',.61,-.55],['bench',.61,.55]],
 tavern:[['counter',.10,-.55],['barrel',.58,-.51],['hearth',-.66,0],['table',.21,.48],['bench',.57,.48],...TAVERN_COTS.map(([x,y])=>['cot',x,y])],
 smith:[['forge',-.57,-.49],['anvil',-.17,.47],['barrel',.45,-.56],['rack',.19,.63],['bench',-.64,.52]],
 builder:[['table',-.55,-.44],['ledger',-.55,-.44,.36],['cart',-.40,.48],['rack',.19,-.63],['crate',.28,.60]],
 barracks:[['cot',-.55,-.52],['cot',-.55,.55],['rack',.38,-.67],['chest',-.56,.03],['table',.18,.55]],
 range:[['target',-.74,-.35],['target',-.74,.35],['rack',.05,-.67],['bench',.30,.58],['crate',-.22,.59]],
 university:[['books',-.57,-.50],['books',-.57,.53],['lectern',-.55,0],['table',.30,-.49],['ledger',.30,-.49,.36],['stool',.32,.55]],
 tower:[['chest',-.44,-.42],['rack',-.36,.50],['brazier',.21,-.47]],
 bloomery:[['kiln',-.56,-.47],['ore',-.27,.54],['brazier',.18,-.62],['barrel',.45,.52],['anvil',-.53,.52]],
 joinery:[['bench',-.55,-.56],['logs',-.61,.48],['rack',.15,-.65],['crate',.40,.50],['stool',-.06,-.49]],
 tannery:[['vat',-.52,-.41],['vat',-.50,.44],['rack',.20,.65],['bench',.19,-.53],['barrel',.50,-.49]],
 dyehouse:[['vat',-.56,-.47],['vat',-.56,.47],['loom',.07,-.59],['rack',.33,.57],['bowl',.40,-.50]],
 pottery:[['kiln',-.55,-.47],['wheel',-.34,.48],['shelf',.22,-.61],['jar',.28,.55],['jar',.50,.46]],
 glassworks:[['kiln',-.55,-.43],['bench',-.31,.53],['shelf',.25,-.57],['jar',.29,.56],['brazier',-.13,-.51]],
 gristmill:[['millstone',-.47,.03],['sack',-.11,-.54],['sack',-.17,.57],['chest',.20,-.46]],
 bakehouse:[['kiln',-.55,-.49],['table',-.27,.50],['sack',.24,-.57],['loaf',-.29,.51,.36],['shelf',.40,.58]],
 farmstead:[['crib',-.59,-.44],['sack',-.58,.56],['barrel',-.19,.53],['rack',.03,-.65],['basket',.24,.64],['bench',.36,-.50]],
 loomhouse:[['loom',-.53,-.45],['loom',-.56,.53],['sack',.17,-.59],['rack',.32,.64],['stool',.48,-.53]]
});
const furnitureArt={
 basket:[.24,.22,.18,'#ad8b53','#c5a668'],barrel:[.25,.25,.32,'#826144','#b4966f'],shelf:[.49,.19,.55,'#6c513b','#c49e71'],bowl:[.22,.20,.12,'#886c5b','#ab8847'],
 slate:[.075,.68,.96,'#7f6941','#526568'],desk:[.31,.32,.38,'#82583c','#b29760'],
 bench:[.54,.24,.34,'#886046','#c29a70'],logs:[.50,.32,.23,'#936643','#caab70'],log:[.34,.18,.15,'#7c5b43','#b78e64'],rack:[.40,.17,.58,'#775644','#aaa095'],
 mine:[.52,.50,.11,'#2f2826','#9a8068'],cart:[.34,.21,.28,'#805e3f','#ac8863'],ore:[.24,.22,.21,'#706e75','#9f9397'],
 crate:[.30,.28,.27,'#95704d','#bd976d'],sack:[.21,.20,.27,'#b59d7b','#d6bf98'],counter:[.56,.30,.48,'#845b42','#be9163'],
 scales:[.22,.14,.22,'#716450','#d1b575'],chest:[.34,.25,.26,'#795642','#a5a09f'],table:[.43,.32,.36,'#896548','#b58d63'],ledger:[.17,.11,.032,'#e0caae','#b58568'],
 forge:[.48,.33,.55,'#66616a','#e2855d'],anvil:[.24,.22,.31,'#775940','#989ba5'],cot:[.51,.30,.21,'#84624c','#7f8574'],
 campaignMap:[.35,.25,.018,'#8c945f','#cfbd8a'],target:[.18,.21,.55,'#8b705b','#d7b471'],books:[.40,.20,.76,'#694a3e','#9c7270'],lectern:[.27,.25,.56,'#815940','#b58c62'],
 crib:[.48,.28,.43,'#90724a','#c2aa68'],stool:[.20,.18,.23,'#876448','#a88b63'],brazier:[.22,.21,.24,'#666162','#e59459'],kiln:[.43,.38,.66,'#886b60','#e18a60'],
 vat:[.41,.32,.30,'#83705d','#798b6e'],loom:[.33,.24,.64,'#79573d','#ac8895'],wheel:[.29,.26,.33,'#8f7457','#b19a87'],
 jar:[.17,.16,.30,'#a88876','#c5a49b'],millstone:[.43,.38,.26,'#888785','#aba9a3'],loaf:[.15,.09,.09,'#c09555','#d9b277']
};
furnitureArt.hearth=[.29,.24,.42,'#605457','#db8862'];
Object.assign(furnitureArt,{
 standingTorch:[.28,.25,1.0,'#744e2f','#756055'],wallSconce:[.20,.27,.98,'#4e4b42','#887761'],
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
 campaignMap:['Campaign relief map',{wood:2,fiber:1}],basket:['Wicker basket',{fiber:3}],barrel:['Coopered barrel',{wood:3}],shelf:['Wall shelf',{wood:3}],bowl:['Carved bowl',{wood:1}],
 slate:['Writing slate',{stone:2,wood:1}],desk:['Writing desk',{wood:4}],bench:['Wooden bench',{wood:3}],logs:['Stacked firewood',{wood:2}],log:['Chopping log',{wood:1}],rack:['Tool rack',{wood:3}],
 mine:['Mine grate',{wood:2,ore:1}],cart:['Workshop trolley',{wood:4}],ore:['Ore display',{ore:2}],crate:['Wooden crate',{wood:2}],sack:['Burlap sack',{fiber:3}],counter:['Shop counter',{wood:4}],
 scales:['Merchant scales',{wood:1,ore:1}],chest:['Wooden chest',{wood:3,ore:1}],table:['Wooden table',{wood:4}],ledger:['Ledger',{fiber:3}],
 forge:['Forge fixture',{stone:4,ore:2}],anvil:['Anvil fixture',{ore:3}],cot:['Cot',{wood:3,fiber:3}],target:['Practice target',{wood:2,fiber:1}],
 books:['Bookcase',{wood:3,fiber:2}],lectern:['Reading lectern',{wood:3}],crib:['Crib',{wood:3,fiber:1}],stool:['Wooden stool',{wood:2}],brazier:['Brazier',{stone:2,ore:1}],
 kiln:['Kiln fixture',{stone:4,clay:2}],vat:['Wooden vat',{wood:4}],loom:['Loom fixture',{wood:4,fiber:2}],wheel:['Potter’s wheel',{wood:3}],jar:['Clay jar',{clay:2}],millstone:['Millstone fixture',{stone:4}],
 loaf:['Display bread',{flour:1}],hearth:['Stone hearth',{stone:3}],
 standingTorch:['Standing torch',{wood:2,stone:1,fiber:1}],wallSconce:['Wall torch sconce',{wood:1,ore:1,fiber:1}],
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
    kind==='lanternPost'?{outdoorOnly:true,roadsideOnly:true}:{};
  return [item,makeFurnishing(item,kind,name,cost,...furnitureArt[kind],restrictions)];
 }),
 ...Object.values(YARD_FURNITURE).map(row=>[row.item,row])
]));
export const furnitureItem=item=>typeof item==='string'&&Object.hasOwn(FURNITURE_ITEMS,item)?FURNITURE_ITEMS[item]:null;
export const lightingItem=item=>{const o=furnitureItem(item);return !!o&&(!!o.portableOnly||Object.hasOwn(LIGHT_FIXTURES,o.kind));};
export const furnitureScale=b=>{
 const {w,h}=architectureBounds(b);
 return Math.max(.44,Math.min(1.35,w,h*1.24));
};
export function furniturePreview(b,item,x,y,angle=0,id=null){
 const o=furnitureItem(item);if(!o||o.portableOnly||b&&o.outdoorOnly||!b&&o.wallOnly)return null;
 const {kind,w,d,t,ink,trim,yardKind}=o,z=b?furnitureScale(b):1;
 return {id,item,kind,x,y,z:0,w:w*z,d:d*z,t,ink,trim,angle,...(yardKind?{yardKind}:{})};
}
// Only changed buildings persist an override. Procedural legacy fixtures
// keep stable IDs and continue to use their existing artwork and layout.
export function architectureFurnishings(b,story=0,plan=null){
 const {w,h}=architectureBounds(b),layout=residenceLayout(b,story,plan)??furnishingSets[b.type]??[];
 const flight=plan?.ramps?.filter(r=>r.lower===story||r.lower+1===story)??[], overrides=b.furniture??{};
 const rows=[];
 for(let i=0;i<layout.length;i++){
  const [kind,u,v,z=0]=layout[i],id='default:'+b.type+':'+story+':'+i;
  if(overrides.removed?.[id]===true)continue;
  const prop=furniturePreview(b,'furn_'+kind,u*w,v*h,0,id);
  if(!prop||flight.some(r=>Math.abs(prop.y-r.v)<r.half+prop.d*.5+.06))continue;
  rows.push({...prop,z:z>0&&!rows.some(q=>q.z===0&&furnitureOverlap(prop,q))?0:z});
 }
 for(const entry of overrides.placed??[]){
  if(entry.floor!==story)continue;
  const prop=furniturePreview(b,entry.item,entry.x,entry.y,entry.angle,entry.id);
  if(prop)rows.push(prop);
 }
 return rows;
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
