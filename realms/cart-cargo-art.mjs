// Public silhouette descriptors contain no ledger amount, quality, owner or producer.
const density=12, baseX=.80, baseY=.46;
const validKey=k=>typeof k==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,47}$/.test(k);
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
const TAU=Math.PI*2;
function noise(s){
 let h=2166136261;
 for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}
 h^=h>>>16;return (h>>>0)/4294967296;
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
 wood:['timber','#76543a','#ca9c66'],log:['timber','#76543a','#ca9c66'],firewood:['timber','#865534','#dba773'],
 plank:['planks','#ac8055','#75543d'],planks:['planks','#ac8055','#75543d'],stone:['stone','#888680','#c4bfb1'],
 gravel:['stone','#5f6463','#aaa89f'],clay:['stone','#a47154','#cf9a74'],ore:['stone','#63616d','#bc8662'],
 crystal:['shards','#6f9caa','#bed6d7'],coal:['stone','#373739','#6b6664'],gold:['coins','#dcb04c','#fff28f'],
 fiber:['stalks','#c0b386','#887846'],grain:['stalks','#d6af5f','#997344'],wheat:['stalks','#d6af5f','#997344'],
 water:['jug','#766349','#95bbbe'],freshMilk:['jug','#c8b58f','#f2e7c6'],rawWool:['roll','#d7ceb0','#a89b83'],
 woolYarn:['spool','#a88a73','#d9c5a1'],yarn:['spool','#a88a73','#d9c5a1'],woolCloth:['cloth','#858571','#c7bfa2'],
 cloth:['cloth','#c3b393','#f0e3c9'],rag:['cloth','#96928a','#d0bf9c'],rawHide:['cloth','#8e5e46','#b98557'],
 feathers:['stalks','#bbb5a9','#e8e1d0'],meat:['loaf','#88453a','#e6b8a3'],farmEgg:['bowl','#936a42','#eee2bf'],
 cheese:['loaf','#cb9d48','#ebd58a'],bandage:['cloth','#a2a7ab','#d7d4c8'],ice:['shards','#97b6bb','#d2ebeb'],
 dirt:['sack','#765b43','#a58861'],sand:['sack','#b7a076','#e1cfa0'],salt:['bowl','#b7a593','#eee2c9'],
 manure:['sack','#53483a','#82765b'],compost:['sack','#504735','#8b785b'],food:['sack','#a58655','#c6ad81']
};
const berry={serviceberry:'#694d8f',blackberry:'#4e455d',salmonberry:'#e78750',berry:'#9b4147'};
function style(k){
 if(Object.hasOwn(ink,k))return ink[k];
 if(Object.hasOwn(berry,k))return ['bowl','#a77345',berry[k]];
 if(/berry|berries|apple|mushroom|fruit|herb|onion|carrot|potato|vegetable/i.test(k))return ['bowl','#ad7850','#a59a54'];
 if(/loaf|bread|food|stew|meal|fish|roast|cheese|sausage|jerky/i.test(k))return ['loaf','#b37d52','#ecba76'];
 if(/ingot|fitting|nail|brick|bar|tile/i.test(k))return ['planks','#859196','#b6c2bd'];
 if(/arrow|bolt|pole|rope/i.test(k))return ['stalks','#87613c','#bea87b'];
 if(/sword|axe|pick|shovel|staff|wand|bow|weapon|tool|shield|crook|hammer|shears|lantern|torch|book|dagger|armor|robe|leather|pack/i.test(k))
  return ['gear','#836248','#d5d3ba'];
 if(/scroll|parchment|paper|yarn/i.test(k))return ['roll','#c4ad82','#e4cea2'];
 if(/rag|cloth|wrap|bandage|fabric/i.test(k))return ['cloth','#beb89f','#e4d9bf'];
 if(/basket|bowl|jar|jug|glass|pottery|bottle|water/i.test(k))return ['jug','#a97754','#cdaa78'];
 if(/^furn_/i.test(k))return ['crate','#ad7f4e','#704a33'];
 return ['sack',['#a88658','#866747','#aa895f','#86775e','#997652'][Math.floor(noise(k)*5)],'#d6b786'];
}
export function cartCargoLayout(id,visual){
 const input=(visual?.samples??[]).filter(row=>Array.isArray(row)&&validKey(row[0])&&Number.isFinite(row[1]));
 const crate=visual?.animal??null;
 // The cage has reserved deck space. Every stock kind still gets its own
 // representative; heavy stacks show larger silhouettes and a few duplicates.
 const ordered=input.map(([k,n])=>({k,n:clamp(n,1,density)})).sort((a,b)=>noise(id+'|'+a.k)-noise(id+'|'+b.k));
 const parts=[];
 for(const {k,n} of ordered){
  const copies=clamp(1+Math.floor(n/4),1,ordered.length>12?1:ordered.length>6?2:4);
  for(let i=0;i<copies;i++)parts.push({k,n,i});
 }
 const result=[];
 const w=crate?.38:baseX,d=baseY,left=crate?-.09:-.49;
 if(parts.length){
  const count=parts.length, cols=Math.max(1,Math.ceil(Math.sqrt(count*w/d))), rows=Math.ceil(count/cols);
  const dx=w/cols,dy=d/rows,cell=Math.min(dx,dy);
  for(let j=0;j<count;j++){
   const {k,n,i}=parts[j],seed=id+'|'+k+'|'+i;
   const u=left+dx*(j%cols+.5+(noise(seed+'x')-.5)*.24);
   const v=-d*.5+dy*(Math.floor(j/cols)+.5+(noise(seed+'y')-.5)*.24);
   const yaw=noise(seed+'a')*TAU;
   const size=Math.min(cell*(.58+.46*Math.sqrt(n/density)),.10+.30*Math.sqrt(n/density));
   result.push({key:k,u,v,yaw,size,stack:n,ink:style(k)});
  }
 }
 if(crate)result.unshift({key:'live:'+crate,animal:crate,u:parts.length?-.32:-.09,v:0,yaw:0,size:parts.length?.38:.43,ink:['animal','#a2764b','#dbc08d']});
 return result;
}
function shape(key,stack,ink,paint,gear){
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
  const cnt=stack>6?3:2;
  for(let j=0;j<cnt;j++){
   const v=(j-(cnt-1)/2)*.23;
   b(0,v,0,.97,.19,.15,tone,.08*(j-1));
   b(.43,v,.056,.11,.163,.10,edge);b(-.04,v-.045,.15,.70,.019,.012,'#573e30');
  }
 }else if(kind==='planks'||kind==='cloth'){
  for(let j=0;j<(stack>4?3:2);j++)b((j%2)*.035,0,j*.10,kind==='planks'?.93:.73,.54,.085,j%2?tone:edge,j*.07);
  if(kind==='cloth')b(0,.02,.21,.77,.085,.022,'#795f47',1.57);
 }else if(kind==='stalks'){
  for(let j=-1;j<=1;j++)b(0,.15*j,j===0?.048:.016,.94,.10,.12,j===0?tone:edge,j*.18);
  b(0,0,.135,.06,.49,.046,'#886341',-.07);
 }else if(kind==='stone'||kind==='shards'){
  for(let j=0;j<3;j++)stone((j-1)*.22,j%2?.13:-.10,.03,.24-.035*j,.18,.33+(j%2)*.11,j===1?edge:tone);
 }else if(kind==='gear'&&gear?.(key))return;
 else if(kind==='gear'){
  b(0,0,.03,.81,.15,.13,tone);b(.31,0,.105,.28,.31,.075,edge,.26);
 }else if(kind==='coins'){
  disc(-.11,.04,.015,.26,.12,tone);disc(.18,.05,.035,.20,.15,edge);disc(.15,-.12,.04,.13,.06,tone);
 }else if(kind==='roll'||kind==='spool'){
  for(const v of [-.15,.15]){b(0,v,.04,.65,.24,.22,tone,.08);b(.28,v,.08,.09,.238,.17,edge);}
 }else if(kind==='jug'){
  disc(0,0,.02,.31,.49,tone);disc(0,0,.46,.12,.14,edge);disc(0,0,.59,.16,.046,tone);
  b(.25,0,.31,.085,.17,.12,edge);
 }else if(kind==='bowl'){
  disc(0,0,.02,.33,.28,tone);disc(0,0,.285,.325,.075,edge);
  for(const [u,v] of [[-.15,0],[.14,.05],[0,-.16],[.08,.14]])disc(u,v,.31,.074,.075,edge);
 }else if(kind==='loaf'){
  disc(-.03,0,.02,.34,.23,tone);
  for(const u of [-.18,0,.16])b(u,0,.245,.036,.30,.025,edge,.25);
 }else if(kind==='crate'){
  b(0,0,.025,.80,.68,.47,tone);
  for(const u of [-.32,.32])b(u,0,.50,.08,.70,.037,edge);
  b(0,0,.50,.74,.055,.037,edge,.40);
 }else{
  disc(0,0,.02,.29,.38,tone);disc(0,0,.399,.121,.08,edge);
  b(0,0,.43,.35,.06,.035,edge,.30);
 }
}
export function paintFlatCartCargo(ctx,id,visible){
 for(const row of cartCargoLayout(id,visible)){
  ctx.save();ctx.translate(row.u,row.v);ctx.rotate(row.yaw);ctx.scale(row.size,row.size);
  const b=(u,v,z,w,d,h,col,a=0)=>{
   ctx.save();ctx.translate(u,v-z*.18);ctx.rotate(a);ctx.fillStyle=col;ctx.fillRect(-w/2,-d/2,w,d);ctx.restore();
  };
  const disc=(u,v,z,r,h,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(u,v-z*.18,r,r*.72,0,0,TAU);ctx.fill();};
  const stone=(u,v,z,w,d,h,col)=>{
   ctx.beginPath();ctx.moveTo(u-w*.9,v+d*.06-z*.18);ctx.lineTo(u-w*.22,v-d*.8-z*.18);
   ctx.lineTo(u+w*.75,v-d*.42-z*.18);ctx.lineTo(u+w*.89,v+d*.62-z*.18);ctx.lineTo(u-w*.33,v+d*.92-z*.18);
   ctx.closePath();ctx.fillStyle=col;ctx.fill();
  };
  shape(row.key,row.stack,row.ink,{b,disc,stone});ctx.restore();
 }
}
export function addCartCargo(mesh,c,h,actualGear){
 const from=c.angle??0,cs=Math.cos(from),ss=Math.sin(from);
 for(const row of cartCargoLayout(c.id,c.cargoAppearance)){
  const {u,v,size,yaw}=row,a=from+yaw,co=Math.cos(a),si=Math.sin(a);
  const ox=c.x+u*cs-v*ss,oy=c.y+u*ss+v*cs,up=h+.347;
  const at=(x,y,z)=>[ox+(x*co-y*si)*size,oy+(x*si+y*co)*size,up+z*size];
  const b=(x,y,z,w,d,th,col,r=0)=>mesh.box(...at(x,y,z),w*size,d*size,th*size,col,a+r);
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
  shape(row.key,row.stack,row.ink,{b,disc,stone},k=>actualGear?.(mesh,k,{origin:at(-.33,0,.20),axis:[co,si,0],right:[-si,co,0],yaw:a,scale:size*.77,short:true,detail:false}));
 }
}
