import {itemMassTicks} from './item-mass.mjs';

// Public silhouette descriptors contain no ledger amount, quality, owner or producer.
const density=12, maxPieces=18, maxMemo=96;
const validKey=k=>typeof k==='string'&&/^(?:part:)?[A-Za-z][A-Za-z0-9_-]{0,47}$/.test(k);
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
const TAU=Math.PI*2;
function noise(s){
 let h=2166136261;
 for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;return (h>>>0)/4294967296;
}
export function makeCartCargoAppearance(cargo,capacity,weight,animal=null){
 const bulk=Math.max(1,capacity||0);
 const samples=Object.entries(cargo??{}).filter(([k,n])=>validKey(k)&&Number.isFinite(n)&&n>0)
  .sort(([a],[b])=>a<b?-1:a>b?1:0)
  .map(([k,n])=>[k,clamp(Math.ceil(weight(k,n)/bulk*density),1,density)]);
 return {samples,animal:['chicken','goat','sheep','pig'].includes(animal)?animal:null};
}
export function cartCargoStamp({samples=[],animal=null}={}){
 return (animal??'')+'|'+samples.map(([k,n])=>k+':'+n).join(',');
}
const ink={
 wood:['timber','#76543a','#ca9c66'],furn_yard_timber:['timber','#76543a','#ca9c66'],furn_yard_firewood:['timber','#865534','#dba773'],log:['timber','#76543a','#ca9c66'],firewood:['timber','#865534','#dba773'],
 plank:['planks','#ac8055','#75543d'],planks:['planks','#ac8055','#75543d'],stone:['stone','#888680','#c4bfb1'],
 gravel:['stone','#5f6463','#aaa89f'],clay:['stone','#a47154','#cf9a74'],ore:['stone','#63616d','#bc8662'],
 crystal:['shards','#6f9caa','#bed6d7'],coal:['stone','#373739','#6b6664'],gold:['coins','#dcb04c','#fff28f'],
 fiber:['stalks','#c0b386','#887846'],grain:['stalks','#d6af5f','#997344'],wheat:['stalks','#d6af5f','#997344'],
 water:['bucket','#926d48','#77bdcb'],emptyBucket:['bucket','#926d48','#634a33'],freshMilk:['jug','#c8b58f','#f2e7c6'],rawWool:['roll','#d7ceb0','#a89b83'],
 woolYarn:['spool','#a88a73','#d9c5a1'],yarn:['spool','#a88a73','#d9c5a1'],woolCloth:['cloth','#858571','#c7bfa2'],
 cloth:['cloth','#c3b393','#f0e3c9'],rag:['cloth','#96928a','#d0bf9c'],rawHide:['cloth','#8e5e46','#b98557'],
 feathers:['stalks','#bbb5a9','#e8e1d0'],meat:['loaf','#88453a','#e6b8a3'],farmEgg:['bowl','#936a42','#eee2bf'],
 cheese:['loaf','#cb9d48','#ebd58a'],bandage:['cloth','#a2a7ab','#d7d4c8'],ice:['shards','#97b6bb','#d2ebeb'],
 dirt:['sack','#765b43','#a58861'],sand:['sack','#b7a076','#e1cfa0'],salt:['bowl','#b7a593','#eee2c9'],
 barrel:['barrel','#a07150','#58534a'],furn_barrel:['barrel','#a07150','#58534a'],furn_log:['timber','#76543a','#ca9c66'],furn_logs:['timber','#76543a','#ca9c66'],
 furn_crate:['crate','#ad7f4e','#704a33'],furn_chest:['crate','#91603d','#564b3f'],
 manure:['sack','#53483a','#82765b'],compost:['sack','#504735','#8b785b'],food:['sack','#a58655','#c6ad81']
};
const berry={serviceberry:'#694d8f',blackberry:'#4e455d',salmonberry:'#e78750',berry:'#9b4147'};
function style(k){
 if(Object.hasOwn(ink,k))return ink[k];
 if(k.startsWith('part:'))return /stave|wrap|haft|string|leaves|hide|binding|thread|cloth/i.test(k.slice(5))?['stalks','#87613c','#bea87b']:['bar','#859196','#b6c2bd'];
 if(/^(?:.*Ore|granite|basalt|gabbro|calcite|feldspar|quartz|mica|amphibole|pyroxene|peridotite|olivine|garnet|diamond)$/.test(k))return ['stone','#77707a','#b5a59c'];
 if(Object.hasOwn(berry,k))return ['bowl','#a77345',berry[k]];
 if(/berry|berries|apple|mushroom|fruit|herb|onion|carrot|potato|vegetable/i.test(k))return ['bowl','#ad7850','#a59a54'];
 if(/loaf|bread|food|stew|meal|fish|roast|cheese|sausage|jerky/i.test(k))return ['loaf','#b37d52','#ecba76'];
 if(/ingot|fitting|nail|brick|bar$|tile/i.test(k))return ['bar','#859196','#b6c2bd'];
 if(/arrow|bolt|pole|rope/i.test(k))return ['stalks','#87613c','#bea87b'];
 if(/sword|axe|pick|shovel|staff|wand|bow|weapon|tool|shield|crook|hammer|shears|lantern|torch|book|dagger|armor|robe|leather|pack|sack|bag|knife|gauntlet/i.test(k))
  return ['gear','#836248','#d5d3ba'];
 if(/scroll|parchment|paper|yarn/i.test(k))return ['roll','#c4ad82','#e4cea2'];
 if(/rag|cloth|wrap|bandage|fabric/i.test(k))return ['cloth','#beb89f','#e4d9bf'];
 if(/basket|bowl|jar|jug|glass|pottery|bottle|water/i.test(k))return ['jug','#a97754','#cdaa78'];
 if(/^furn_/i.test(k))return ['crate','#ad7f4e','#704a33'];
 return ['sack',['#a88658','#866747','#aa895f','#86775e','#997652'][Math.floor(noise(k)*5)],'#d6b786'];
}
// Cart coordinates in world units, matching the planked tray in assets3d.
// The cart is smaller than a log. Long items may overhang the front or back;
// the amount in the cart never shrinks the individual props.
const trays=new Map(), gearShapes=new Map();
const uprightGear=new Set(['sack','bag','backpack','lantern','furn_lantern','book']);
const gearSizes={
 quarterstaff:[1.12,.07,.08],spellstaff:[1.15,.10,.09],shepherdCrook:[1.13,.23,.09],
 sword:[.81,.23,.06],axe:[.83,.25,.10],hatchet:[.57,.24,.09],shovel:[.96,.21,.10],pick:[.78,.46,.08],
 bow:[.95,.30,.12],crossbow:[.78,.61,.15],ballista:[1.05,.68,.31],wand:[.44,.10,.10],
 hammer:[.46,.20,.12],knife:[.31,.10,.06],woodShield:[.59,.44,.14],book:[.32,.26,.13],
 armor:[.70,.55,.32],leathers:[.61,.52,.27],robes:[.88,.55,.26],lantern:[.18,.18,.28],
 handTorch:[.45,.12,.12],furn_handTorch:[.45,.12,.12],furn_lantern:[.18,.18,.28],
 sack:[.24,.20,.27],bag:[.27,.26,.25],backpack:[.37,.33,.36]
};
const goodsDims={
 timber:[1.05,.22,.18],planks:[.85,.19,.06],bar:[.28,.13,.084],
 stone:[.27,.24,.19],shards:[.21,.19,.18],cloth:[.35,.26,.11],stalks:[.48,.19,.09],
 jug:[.24,.24,.28],bucket:[.29,.29,.26],roll:[.32,.16,.15],spool:[.22,.16,.15],
 barrel:[.41,.41,.51],bowl:[.27,.27,.14],coins:[.14,.14,.042],loaf:[.31,.24,.15],crate:[.47,.36,.28],sack:[.31,.26,.24]
};
function dims(k,kind){
 if(kind==='gear')return Object.hasOwn(gearSizes,k)?gearSizes[k]:[.47,.25,.13];
 if(kind==='timber'&&/firewood/i.test(k))return [.61,.18,.16];
 return goodsDims[kind]??goodsDims.sack;
}
function gearDeck(k,make){
 if(!make)return null;
 if(gearShapes.has(k))return gearShapes.get(k);
 const faces=[],up=uprightGear.has(k);
 const ok=make({tri:(a,b,c,col)=>faces.push([a,b,c,col])},k,{origin:[0,0,0],yaw:0,
  axis:up?[0,0,1]:[1,0,0],right:[0,1,0],scale:1,short:false,detail:false});
 let model=null;
 if(ok&&faces.length){
  const points=faces.flatMap(q=>q.slice(0,3));
  const min=points.reduce((m,p)=>m.map((a,i)=>Math.min(a,p[i])),[Infinity,Infinity,Infinity]);
  const max=points.reduce((m,p)=>m.map((a,i)=>Math.max(a,p[i])),[-Infinity,-Infinity,-Infinity]);
  const origin=[(min[0]+max[0])*.5,(min[1]+max[1])*.5,min[2]];
  model=faces.map(row=>[...row.slice(0,3).map(p=>p.map((n,i)=>n-origin[i])),row[3]]);
  // Approximate painter order only used by the flat renderer.
  model.sort((a,b)=>a[0][2]+a[1][2]+a[2][2]-b[0][2]-b[1][2]-b[2][2]);
 }
 if(gearShapes.size>=64)gearShapes.delete(gearShapes.keys().next().value);
 gearShapes.set(k,model);return model;
}
// Actual oriented footprints permit crossing ends where the rectangular
// bounding boxes overlap but the solid load does not.
function deckOverlap(u,v,w,d,co,si,old){
 const x=u-old.u,y=v-old.v,align=Math.abs(co*old.co+si*old.si),cross=Math.abs(co*old.si-si*old.co);
 return Math.abs(x*co+y*si)<(w+align*old.w+cross*old.d)*.86&&
  Math.abs(-x*si+y*co)<(d+cross*old.w+align*old.d)*.86&&
  Math.abs(x*old.co+y*old.si)<(old.w+align*w+cross*d)*.86&&
  Math.abs(-x*old.si+y*old.co)<(old.d+cross*w+align*d)*.86;
}
function containsTop(row,x,y){
 const u=(x-row.u)*row.co+(y-row.v)*row.si,v=-(x-row.u)*row.si+(y-row.v)*row.co;
 // The real upper surfaces of logs and faceted stones are narrower than
 // their footprint. Don't perch the center of a load on a sloping edge.
 return row.kind==='stone'||row.kind==='shards'
  ?Math.abs(u)/(row.w*.64)+Math.abs(v)/(row.d*.60)<1
  :Math.abs(u)<row.w*.80&&Math.abs(v)<row.d*.69;
}
function placedTop(kind,height){
 // These primitives use less than their full nominal height; use an
 // actual supporting surface instead of leaving a visible air gap.
 return height*({crate:.50,jug:.64,bowl:.385,coins:.095,roll:.26,spool:.26,bucket:.793,loaf:.87}[kind]??.96);
}
function support(kind,mass,u,v,w,d,co,si,collision){
 let lift=0,collisions=0,center=false;
 const edges=[];
 for(const old of collision){
  if(!deckOverlap(u,v,w,d,co,si,old))continue;
  // Timber can sit on the bed or its own pile, never on other cargo.
  // A small fragile item is not a support for denser cargo.
  if(old.pen||(kind==='timber'&&old.kind!=='timber')||
     (old.mass<mass&&old.kind!=='timber'))return null;
  const top=old.top;
  if(top>lift+.012){lift=top;center=false;edges.length=0;}
  if(top<lift-.012)continue;
  lift=Math.max(lift,top);collisions++;
  if(old.kind==='coins'||old.kind==='bowl'||old.kind==='stalks')continue;
  if(containsTop(old,u,v))center=true;
  else edges.push(old);
 }
 if(lift&&!center){
  // A long item can bridge same-height supports, but only with contact
  // to either side of its center. Mere corner overlap cannot lift it.
  const sample=along=>edges.some(old=>containsTop(old,u+co*w*along,v+si*w*along));
  if(!(w>d*1.55&&[-.66,-.37].some(sample)&&[.37,.66].some(sample)))return null;
 }
 return {lift,collisions};
}
export function cartCargoLayout(id,visual){
 const input=Array.isArray(visual?.samples)?visual.samples.filter(row=>Array.isArray(row)&&validKey(row[0])&&Number.isFinite(row[1])&&row[1]>0)
  .sort(([a],[b])=>a<b?-1:a>b?1:0):[];
 const animal=['chicken','goat','sheep','pig'].includes(visual?.animal)?visual.animal:null;
 const key=String(id)+'/'+cartCargoStamp({samples:input,animal});
 if(trays.has(key))return trays.get(key);
 const order=input.map(([k,n])=>{
  const ink=style(k),[width,depth,height]=dims(k,ink[0]);
  return {k,n:clamp(n,1,density),ink,width,depth,height,mass:itemMassTicks(k),scatter:noise(id+'|'+k)};
 }).sort((a,b)=>(b.ink[0]==='timber')-(a.ink[0]==='timber')||b.mass-a.mass||b.width*b.depth-a.width*a.depth||a.scatter-b.scatter||(a.k<b.k?-1:a.k>b.k?1:0));
 const rows=[],collision=[];
 if(animal){
  rows.push({key:'live:'+animal,animal,u:order.length?-.31:-.09,v:0,yaw:0,lift:0,size:animal==='chicken'?.38:.46,ink:['animal','#a2764b','#dbc08d']});
  collision.push({u:rows[0].u,v:0,w:rows[0].size*.48,d:rows[0].size*.43,co:1,si:0,top:.35,pen:true});
 }
 const budget=(animal?10:maxPieces)-rows.length,queue=[];
 // Give each item type a chance to show instead of filling the entire
 // render budget with a single stack. Then place that sample from heavy
 // to light; presentation never changes the actual cargo or its weight.
 for(let copy=0;copy<6&&queue.length<budget;copy++)for(let i=0;i<order.length&&queue.length<budget;i++){
  if(copy<Math.ceil(order[i].n/2))queue.push({i,copy});
 }
 queue.sort((a,b)=>a.i-b.i||a.copy-b.copy);
 for(const {i,copy} of queue){
  const {k,n,ink,width,depth,height,mass}=order[i],kind=ink[0];
  if(kind==='timber'&&order.length>1&&copy>=4)continue;
  const w=width*.5,d=depth*.5,seed=id+'|'+k+'|'+copy+'|';
  const lengthwise=width>.55&&width>depth*1.35,notch=animal?.06:-.09;
  let choice=null;
  // Scatter physical items on the bed, then settle additional pieces
  // onto real lower pieces. Bias timber lengthwise so ends overhang.
  for(let j=0;j<12+collision.length;j++){
   const mark=seed+j+'|',spin=noise(mark+'a');
   const bedTimber=!animal&&kind==='timber'&&j<4;
   const yaw=lengthwise?((spin>.5?Math.PI:0)+(noise(mark+'b')-.5)*(animal?2.02:bedTimber?.27:.73)+TAU)%TAU:spin*TAU;
   const co=Math.cos(yaw),si=Math.sin(yaw),cos=Math.abs(co),sin=Math.abs(si);
   const x=cos*w+sin*d,y=sin*w+cos*d,base=j>=12?collision[j-12]:null;
   if(base?.pen)continue;
   const u=clamp(base?base.u+(noise(mark+'x')-.5)*base.w*.62:notch+(noise(mark+'x')-.5)*(animal?.36:.68),-.49,.31);
   const v=clamp(base?base.v+(noise(mark+'y')-.5)*base.d*.72:bedTimber?(j%2?.139:-.139)+(noise(mark+'y')-.5)*.052:(noise(mark+'y')-.5)*.38,-.22,.22);
   // Avoid lifting more than necessary; anchored samples rescue tight
   // loads without snapping positions or yaw onto a common grid.
   const rest=support(kind,mass,u,v,w,d,co,si,collision);
   if(!rest||rest.lift>1.02)continue;
   const {lift,collisions}=rest;
   const overSide=Math.max(0,Math.abs(v)+y-.255),overEnd=Math.max(0,Math.abs(u+.09)+x-.46);
   const spread=!animal&&kind==='timber'&&copy===0&&n>2?.30*Math.max(0,.14-Math.abs(v)):0;
   const score=lift*1.7+collisions*.012+overSide*2.5+overEnd*(lengthwise?.38:1.2)+noise(mark+'r')*.035+spread;
   if(!choice||score<choice.score)choice={u,v,co,si,yaw,lift,score};
  }
  if(!choice)continue;
  const {u,v,co,si,yaw,lift}=choice;
  rows.push({key:k,u,v,yaw,lift,size:width,dims:[width,depth,height],stack:n,ink});
  collision.push({u,v,w,d,co,si,top:lift+placedTop(kind,height),mass,kind});
 }
 rows.sort((a,b)=>a.lift-b.lift);
 if(trays.size>=maxMemo)trays.delete(trays.keys().next().value);
 trays.set(key,rows);
 return rows;
}
function shape(key,ink,paint){
 const [kind,tone,edge]=ink;
 const {b,disc,stone}=paint;
 if(kind==='animal'){
  b(0,0,0,.96,.86,.12,tone);
  for(const u of [-.45,.45])for(const v of [-.40,.40])b(u,v,.06,.065,.065,.64,edge);
  for(const u of [-.34,0,.34])for(const v of [-.40,.40])b(u,v,.13,.04,.052,.46,tone);
  for(const z of [.15,.56,.66])for(const v of [-.40,.40])b(0,v,z,.98,.074,.055,edge);
  for(const z of [.15,.56,.66])for(const u of [-.45,.45])b(u,0,z,.075,.86,.055,edge);
  const a=key.slice(5),col={chicken:'#f0e0bd',goat:'#c1b198',pig:'#d4958c',sheep:'#d9d4c1'}[a]??'#b99d80';
  disc(-.06,.03,.15,.26,.32,col);disc(.22,.02,.28,.16,.17,col);
  if(a==='pig')disc(.33,.018,.27,.067,.08,'#d08a85');
  if(a==='chicken'){disc(.21,.01,.42,.061,.095,'#b35043');b(.34,.02,.30,.09,.08,.055,'#dcaa46');}
  if(a==='goat')for(const v of [-.075,.075])b(.20,v,.39,.055,.041,.15,'#84745c',.3);
 }else if(kind==='timber'){
  b(-.015,0,0,.94,.88,.75,tone);
  b(0,0,.65,.89,.68,.23,tone,.019);
  for(const tip of [-.466,.466])b(tip,0,.075,.055,.80,.71,edge);
  b(-.042,-.26,.875,.69,.06,.09,'#573e30',.018);
  b(.079,.225,.862,.44,.08,.081,'#573e30',-.046);
 }else if(kind==='planks'||kind==='cloth'||kind==='bar'){
  b(0,0,0,.96,.87,.74,tone,0);
  b(.008,-.018,.72,.91,.80,.25,edge,.025);
  if(kind==='cloth')b(0,.02,.97,.77,.075,.03,'#795f47',1.57);
 }else if(kind==='stalks'){
  for(let j=-1;j<=1;j++)b(0,.26*j,j===0?.10:.016,.91,.24,.72,j===0?tone:edge,j*.12);
  b(0,0,.77,.095,.81,.21,'#886341',-.07);
 }else if(kind==='stone'||kind==='shards'){
  stone(0,0,0,.47,.43,.96,tone);
  if(kind==='shards')stone(.19,.14,.02,.21,.20,.69,edge);
 }else if(kind==='gear'){
  b(0,0,.03,.81,.15,.13,tone);b(.31,0,.105,.28,.31,.075,edge,.26);
 }else if(kind==='coins'){
  disc(-.11,.04,.015,.26,.12,tone);disc(.18,.05,.035,.20,.15,edge);disc(.15,-.12,.04,.13,.06,tone);
 }else if(kind==='roll'||kind==='spool'){
  for(const v of [-.15,.15]){b(0,v,.04,.65,.24,.22,tone,.08);b(.28,v,.08,.09,.238,.17,edge);}
 }else if(kind==='bucket'){
  disc(0,0,0,.46,.69,tone);disc(0,0,.10,.47,.10,'#5c574c');disc(0,0,.63,.48,.13,'#6d6455');
  disc(0,0,.743,.402,.04,edge);b(0,0,.745,.91,.068,.14,'#887b63',.50);
 }else if(kind==='barrel'){
  disc(0,0,0,.43,.89,tone);disc(0,0,.16,.46,.067,edge);disc(0,0,.69,.46,.067,edge);
  disc(0,0,.86,.43,.088,tone);b(0,0,.947,.72,.042,.04,edge,.32);
 }else if(kind==='jug'){
  disc(0,0,.02,.46,.64,tone);disc(0,0,.46,.12,.14,edge);disc(0,0,.59,.16,.046,tone);
  b(.25,0,.31,.085,.17,.12,edge);
 }else if(kind==='bowl'){
  disc(0,0,.02,.46,.28,tone);disc(0,0,.285,.47,.10,edge);
  for(const [u,v] of [[-.15,0],[.14,.05],[0,-.16],[.08,.14]])disc(u,v,.31,.074,.075,edge);
 }else if(kind==='loaf'){
  disc(-.03,0,.02,.44,.83,tone);
  for(const u of [-.18,0,.16])b(u,0,.83,.036,.57,.12,edge,.25);
 }else if(kind==='crate'){
  b(0,0,.025,.80,.68,.47,tone);
  for(const u of [-.32,.32])b(u,0,.50,.08,.70,.037,edge);
  b(0,0,.50,.74,.055,.037,edge,.40);
 }else{
  disc(0,0,.02,.46,.76,tone);disc(0,0,.78,.19,.12,edge);
  b(0,0,.89,.44,.09,.07,edge,.30);
 }
}
export function paintFlatCartCargo(ctx,id,visible,actualGear){
 for(const row of cartCargoLayout(id,visible)){
  const {u,v,lift,yaw,size}=row,[width,depth,height]=row.dims??[size,size,size];
  const co=Math.cos(yaw),si=Math.sin(yaw);
  ctx.save();ctx.translate(u,v-lift*.17);
  const model=row.ink[0]==='gear'?gearDeck(row.key,actualGear):null;
  if(model){
   const at=([x,y,z])=>[x*co-y*si,x*si+y*co-z*.17];
   for(const [a,b,c,col] of model){
    const p=at(a),q=at(b),r=at(c);
    ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.lineTo(...r);ctx.closePath();ctx.fill();
   }
   ctx.restore();continue;
  }
  ctx.rotate(yaw);
  const b=(u,v,z,w,d,h,col,a=0)=>{
   ctx.save();ctx.translate(u*width,v*depth-z*height*.17);ctx.rotate(a);ctx.fillStyle=col;
   ctx.fillRect(-w*width/2,-d*depth/2,w*width,d*depth);ctx.restore();
  };
  const disc=(u,v,z,r,h,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(u*width,v*depth-z*height*.17,r*width,r*depth,0,0,TAU);ctx.fill();};
  const stone=(u,v,z,w,d,h,col)=>{
   const n=v*depth-z*height*.17;u*=width;w*=width;d*=depth;
   ctx.beginPath();ctx.moveTo(u-w*.9,n+d*.06);ctx.lineTo(u-w*.22,n-d*.8);
   ctx.lineTo(u+w*.75,n-d*.42);ctx.lineTo(u+w*.89,n+d*.62);ctx.lineTo(u-w*.33,n+d*.92);
   ctx.closePath();ctx.fillStyle=col;ctx.fill();
  };
  shape(row.key,row.ink,{b,disc,stone});ctx.restore();
 }
}
export function addCartCargo(mesh,c,h,actualGear){
 const from=c.angle??0,cs=Math.cos(from),ss=Math.sin(from);
 for(const row of cartCargoLayout(c.id,c.cargoAppearance)){
  const {u,v,size,yaw,lift}=row,a=from+yaw,co=Math.cos(a),si=Math.sin(a);
  const ox=c.x+u*cs-v*ss,oy=c.y+u*ss+v*cs,up=h+.347+lift;
  const located=(x,y,z)=>[ox+x*co-y*si,oy+x*si+y*co,up+z];
  const model=row.ink[0]==='gear'?gearDeck(row.key,actualGear):null;
  if(model){
   for(const [a,b,c,col] of model)mesh.tri(located(...a),located(...b),located(...c),col);
   continue;
  }
  const [width,depth,height]=row.dims??[size,size,size];
  const at=(x,y,z)=>located(x*width,y*depth,z*height);
  const b=(x,y,z,w,d,th,col,r=0)=>mesh.box(...at(x,y,z),w*width,d*depth,th*height,col,a+r);
  const disc=(x,y,z,r,th,col)=>{
   const rim=(i,height)=>at(x+Math.cos(i*Math.PI/3)*r,y+Math.sin(i*Math.PI/3)*r,height);
   for(let j=0;j<6;j++){
    mesh.quad(rim(j,z),rim(j+1,z),rim(j+1,z+th),rim(j,z+th),col);
    mesh.tri(at(x,y,z+th),rim(j,z+th),rim(j+1,z+th),col);
   }
  };
  const stone=(x,y,z,w,d,th,col)=>{
   const p=[at(x-w,y,z),at(x,y-d,z),at(x+w,y,z),at(x,y+d,z)],top=at(x+.06,y-.06,z+th);
   for(let j=0;j<p.length;j++)mesh.tri(p[j],p[(j+1)%p.length],top,col);
  };
  shape(row.key,row.ink,{b,disc,stone});
 }
}
