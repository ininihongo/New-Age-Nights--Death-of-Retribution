// Wayfarers • local axes are forward, left, up. Keep geometry independent of the camera.
const tau=2*Math.PI,cos=Math.cos,sin=Math.sin,sides=[-1,1];
const oak='#96603e',bark='#583b30',brass='#d29e54',iron='#515463',steel='#abbac1',bone='#ead7af';
export function frame(x,y,h,a=0,m=1){
 const c=m*cos(a),s=m*sin(a);
 return ([u,v,z])=>[x+c*u-s*v,y+s*u+c*v,h+m*z];
}
export function facets(mesh,at,opacity=1){
 const tri=(a,b,c,k)=>mesh.tri(at(a),at(b),at(c),k,opacity);
 const quad=(a,b,c,d,k)=>{tri(a,b,c,k);tri(a,c,d,k);};
 function ring([x,y,z],rx,ry,n,t=0){
  return Array.from({length:n},(_,i)=>[x+rx*cos(t+i*tau/n),y+ry*sin(t+i*tau/n),z]);
 }
 function join(a,b,k){
  for(let i=0;i<a.length;i++){const j=(i+1)%a.length;quad(a[i],a[j],b[j],b[i],k);}
 }
 function cap(r,p,k,flip=false){
  for(let i=0;i<r.length;i++){const j=(i+1)%r.length;tri(p,r[flip?j:i],r[flip?i:j],k);}
 }
 function gem(x,y,z,w,d,h,k,n=6,t=0){
  const r=ring([x,y,z],w,d,n,t);cap(r,[x,y,z-h],k,true);cap(r,[x,y,z+h],k);
 }
 function mass(x,y,z,w,d,h,k,n=7,t=0){
  const a=ring([x,y,z-h*.51],w*.85,d*.85,n,t),b=ring([x,y,z+h*.36],w,d,n,t+.32);
  cap(a,[x,y,z-h],k,true);join(a,b,k);cap(b,[x,y,z+h],k);
 }
 function rod(a,b,r,q,k,n=6){
  const [x,y,z]=b.map((v,i)=>v-a[i]),l=Math.hypot(x,y,z),m=Math.hypot(x,y);
  if(l<1e-6)return;
  const u=m?-y/m:1,v=m?x/m:0;
  const rim=(p,d)=>Array.from({length:n},(_,i)=>{
   const c=d*cos(i*tau/n),s=d*sin(i*tau/n);
   return [p[0]+u*c-v*s*z/l,p[1]+v*c+u*s*z/l,p[2]+s*m/l];
  });
  const low=rim(a,r);cap(low,a,k,true);
  if(!q){cap(low,b,k);return;}
  const high=rim(b,q);join(low,high,k);cap(high,b,k);
 }
 function box(x,y,z,w,d,h,k){
  const a=ring([x,y,z],w/Math.SQRT2,d/Math.SQRT2,4,Math.PI/4),b=a.map(([u,v])=>[u,v,z+h]);
  join(a,b,k);quad(...b,k);quad(...a.reverse(),k);
 }
 return {tri,quad,gem,mass,rod,box,ring,join};
}
const rock={
 amphibole:['#293f43','#63998a'],basalt:['#373742','#676275'],calcite:['#e2b892','#fff2d6'],crystal:['#6484b7','#86eee7'],
 diamond:['#7bb1d6','#eefbff'],feldspar:['#c07763','#f2ad95'],gabbro:['#484b44','#929987'],garnet:['#842543','#f55453'],
 granite:['#887371','#d4b7a0'],mica:['#776563','#f7d290'],olivine:['#71833b','#c1d35a'],peridotite:['#3f5d42','#90ad54'],
 pyroxene:['#394944','#88b493'],quartz:['#a991be','#f5e0fb'],silverOre:['#595668','#e0e4ef'],zincOre:['#545f6b','#9eb8c4'],ice:['#74badb','#cefdff']
};
const fruit={blackberry:'#482d58',huckleberry:'#4f508f',salmonberry:'#f1803b',serviceberry:'#9d3753'};
const heaps={wetDirt:'#593c30',snow:'#e4f2fd',sand:'#e4b979',dirt:'#965e43',manure:'#615037',rawWool:'#eee0ba'};
export function loose(mesh,key,at){
 const {gem,mass,rod,box,tri}=facets(mesh,at);
 if(Object.hasOwn(rock,key)){
  const [k,l]=rock[key],i=Object.keys(rock).indexOf(key),crystal=/crystal|quartz|calcite|ice|amphibole/.test(key);
  if(key==='diamond'){
   rod([0,0,.004],[0,0,.16],.014,.18,k,8);rod([0,0,.16],[0,0,.23],.18,.092,l,8);
  }else{
   mass(0,0,.074,.218,.149,.082,k,6,i);
   for(let j=0;j<3+i%3;j++){
    const a=j*2.4+i,r=j?.113:0,x=r*cos(a),y=r*sin(a),z=(crystal?.32:.174)+(i%4)*.013-j*.021;
    if(crystal)rod([x*.6,y*.6,.054],[x,y,z-.045],.066,.049,j%2?k:l,5);
    gem(x,y,z-(crystal?.04:.03),.066,.052,crystal?.103:.064,j===1?k:l,4+i%3,a);
   }
  }
 }else if(Object.hasOwn(fruit,key)){
  for(let i=0;i<9;i++)mass(.13*cos(i*2.4)*(i<6?1:.5),.101*sin(i*2.4),i<6?.064:.138,.065,.062,.073,fruit[key],5);
  for(const s of sides)gem(s*.076,0,.206,.107,.05,.033,s>0?'#549051':'#90b459',4);
  rod([0,0,.156],[.056,.02,.29],.013,.009,bark);
 }else if(Object.hasOwn(heaps,key)){
  for(let i=0;i<6;i++)mass(.11*cos(i*2.4),.081*sin(i*2.4),i<4?.06:.103,.133,.107,key==='rawWool'?.121:.076,heaps[key],6,i);
  if(key==='wetDirt'||key==='snow')gem(.05,.032,.174,.07,.045,.016,key==='snow'?'#ffffff':'#aa8067');
  if(key==='manure')for(let i=0;i<3;i++)rod([-.11,i*.05,.132],[.13,.07,.155],.009,.004,brass,3);
 }else if(key==='iceBlock'){
  box(0,0,0,.45,.26,.222,'#95cfe4');box(0,0,.222,.41,.242,.031,'#ddfaff');
  tri([-.2,-.131,.221],[.03,-.131,.221],[-.12,-.131,.052],'#c6ebf9');
 }else if(key==='farmEgg'||key==='seed'){
  rod([0,0,0],[0,0,.106],.14,.21,oak,9);rod([0,0,.085],[0,0,.114],.211,.21,brass,9);
  for(let i=0;i<(key==='seed'?12:3);i++){
   const egg=key==='farmEgg',r=egg?.082:i*.011;
   mass(r*cos(2.3*i),r*sin(2.3*i),egg?.157:.142,egg?.073:.045,egg?.067:.026,egg?.098:.039,egg?bone:i%2?brass:'#f6db90',6,i);
  }
 }else if(key==='freshMilk'){
  rod([0,0,0],[0,0,.21],.096,.125,bone,9);rod([0,0,.21],[0,0,.29],.125,.057,'#fff6d4',9);
  rod([0,0,.29],[0,0,.34],.065,.073,'#70999e',9);rod([0,0,.34],[0,0,.36],.046,.05,oak);
  for(const z of [.09,.26])rod([.082,0,z],[.177,0,.187],.022,.019,bone);
 }else if(key==='feather'){
  rod([-.23,0,.022],[.2,0,.147],.011,.006,brass);
  for(let i=0;i<7;i++)for(const s of sides){
   const x=i*.042-.146,z=.054+i*.012;
   tri([x,0,z],[x+.061,0,z+.017],[x+.105,s*.092*sin((i+2)*.36),z+.046],s>0?bone:'#fff9e9');
  }
 }else if(key==='meat'){
  rod([0,0,.087],[.238,0,.13],.035,.024,bone);mass(.227,0,.129,.041,.064,.05,bone);
  mass(-.04,0,.11,.196,.134,.114,'#ae4640');gem(-.083,0,.216,.112,.078,.025,'#f19878');
 }else if(key==='mixed'){
  mass(0,0,.127,.227,.174,.15,'#b58c5e');rod([0,0,.213],[0,0,.31],.057,.107,oak);
  for(const s of sides)rod([-.19,s*.065,.126],[.18,s*.065,.215],.033,.033,bark);
  gem(.04,0,.255,.089,.07,.074,'#74984e');
 }else return false;
 return true;
}
export function fieldTool(mesh,key,at,short){
 if(!['wood','hammer','knife','greatclub','sickle'].includes(key))return false;
 const {rod,box,mass}=facets(mesh,at);
 const club=key==='greatclub',z=club?(short?.49:.72):key==='wood'?.31:.244;
 rod([0,0,-(club?.22:.12)],[0,0,z],club?.045:.028,club?.067:.032,oak,7);
 if(key==='wood'){
  rod([0,0,-.26],[0,0,.32],.092,.081,bark,7);rod([0,0,.32],[0,0,.326],.071,.071,brass,7);
  rod([0,0,.088],[.115,0,.214],.042,.022,oak);return true;
 }
 for(let i=0;i<4;i++)rod([0,0,i*.044-.094],[0,0,i*.044-.056],club?.052:.033,club?.052:.034,bark,7);
 if(club){
  mass(0,0,z-.12,.118,.119,.272,oak);
  for(const p of [z-.21,z-.046])rod([0,0,p],[0,0,p+.044],.121,.12,iron,8);
  for(let i=0;i<6;i++)rod([.081*cos(i*tau/6),.081*sin(i*tau/6),z-.11],[.174*cos(i*tau/6),.174*sin(i*tau/6),z-.055],.031,0,steel,4);
 }else if(key==='hammer'){
  box(0,0,z-.08,.296,.11,.115,iron);for(const s of sides)box(s*.14,0,z-.084,.052,.122,.125,steel);
 }else if(key==='knife'){
  box(0,0,.098,.128,.045,.025,brass);rod([0,0,.118],[0,0,.281],.047,.036,steel,4);rod([0,0,.28],[.031,0,.405],.036,0,steel,4);
 }else{
  const p=i=>[.129-.129*cos(i*.465),0,z+.153*sin(i*.465)];
  for(let i=0;i<8;i++)rod(p(i),p(i+1),.037-i*.003,i===7?0:.037-(i+1)*.003,steel,4);
 }
 return true;
}
export function conveyance(mesh,key,at,stage=100){
 const {rod,box,mass,quad}=facets(mesh,at);
 if(key==='stakes'){
  for(const x of [-.29,.29])for(const y of [-.29,.29]){
   rod([x,y,0],[x,y,.305],.033,.026,oak,5);rod([x,y,.305],[x,y,.368],.026,0,bone,5);
   rod([x,y,.202],[-y,x,.202],.01,.01,brass,4);
  }
 }else if(key==='ballista'){
  for(const s of sides)box(0,s*.143,.008,.55,.079,.082,bark);
  box(0,0,.064,.36,.39,.08,oak);
  rod([0,0,.13],[0,0,.185],.149,.12,iron,8);
  if(stage===100||stage===25)return;
  box(0,0,.18,.78,.129,.117,oak);
  if(stage===75)for(const s of sides)rod([.25,0,.222],[.13,s*.42,.222],.056,.023,bark);
 }else{
  const covered=key==='caravan';
  for(let i=0;i<5;i++)box(0,(i-2)*.099,.219,.854,.097,.076,i%2?oak:'#b47a4f');
  for(const s of sides){
   box(.43,s*.172,.204,.715,.041,.045,oak);
   for(const x of [-.272,.272]){
    const y=s*.302,p=i=>[x+.183*cos(i*tau/10),y,.193+.183*sin(i*tau/10)];
    rod([x,0,.193],[x,y*1.17,.193],.048,.045,iron);
    for(let i=0;i<10;i++){
     rod(p(i),p(i+1),.031,.031,bark,4);
     if(!(i%2))rod([x,y,.193],p(i),.019,.014,brass,4);
    }
    box(x,s*.239,.28,.045,.048,.23,bark);
   }
   for(const h of [.297,.397])box(0,s*.237,h,.866,.036,.089,oak);
  }
  if(covered){
   const p=(x,i)=>[x,.255*cos(i*Math.PI/6),.476+.305*sin(i*Math.PI/6)];
   for(let i=0;i<6;i++){
    quad(p(-.397,i),p(.397,i),p(.397,i+1),p(-.397,i+1),i%2?'#dfc89a':'#ebd9b4');
    for(const x of [-.397,0,.397])rod(p(x,i),p(x,i+1),.014,.014,bark,4);
   }
  }else for(const s of sides)box(s*.406,0,.291,.043,.446,.122,oak);
 }
}

export function remains(mesh,o,h){
 const c=o.corpse,k=c.shape,skin=c.color??'#866954',person=k==='person';
 const m=({chicken:.52,cattle:1.23,horse:1.23,goat:.82,tusk:1.13,stinger:1.16,shell:1.1})[k]??1;
 const {mass,rod,gem}=facets(mesh,frame(o.x,o.y,h,c.angle??0,m*(c.juvenile?.69:1)));
 if(k==='ooze'){
  for(let i=0;i<5;i++)mass(.22*cos(i*2.4),.14*sin(i*2.4),.043,.213,.15,.052,skin,6,i);return;
 }
 mass(-.057,0,.132,person?.317:.393,person?.175:.227,.134,skin);
 if(!person||!c.decapitated)mass(.343,.03,.106,person?.115:.159,.126,.108,person?'#bb926d':skin);
 if(person){
  if(!c.decapitated)mass(.366,.042,.142,.107,.122,.095,bark);
  rod([-.19,0,.115],[-.13,0,.115],.157,.156,bark,8);
 }
 const count=k==='spider'?4:k==='shell'?3:k==='chicken'||k==='raptor'?1:2;
 for(const s of sides){
  for(let i=0;i<count;i++){
   const x=person?(i?.124:-.22):(i-(count-1)*.5)*.227,y=s*(person&&!i?.086:.146);
   const a=[x,y,.111],b=[x-(person&&!i?.231:.074),y*1.68,.068],d=[b[0]+(person?i?.15:-.19:i%2?.144:-.12),b[1]+s*.051,.051];
   rod(a,b,count>2?.035:.072,.047,skin,5);rod(b,d,.05,.036,person&&i?'#c99a72':bark,5);
  }
  if(['tusk','cattle','goat','stinger'].includes(k))rod([.37,.09*s,.104],[k==='tusk'?.574:.291,.218*s,.133],.04,0,bone);
  if(['hound','pig','horse'].includes(k))gem(.288,.104*s,.162,.078,.064,.067,k==='pig'?'#cd807a':bark);
  if(k==='sheep')mass(-.063,.111*s,.182,.286,.143,.105,bone);
 }
 if(k==='chicken')rod([.438,0,.115],[.618,0,.066],.06,0,brass);
 if(k==='shell')mass(-.052,0,.197,.321,.248,.119,iron);
 if(['hound','raptor','horse','stinger'].includes(k))rod([-.332,0,.135],[-.76,.167,.044],.086,k==='stinger'?.054:0,bark);
}
export function spirit(mesh,o,time,at,color,rim){
 const orb=o.soulForm==='orb',map=([x,y,z])=>at(y,z,x);
 const {mass,gem,rod}=facets(mesh,map,.78),veil=facets(mesh,map,.37);
 if(orb){
  mass(0,0,.48,.111,.111,.112,'#ffffff',8,time);
  veil.mass(0,0,.48,.19,.19,.183,rim,8,-time);
 }else{
  mass(0,0,.618,.155,.186,.189,rim,7);
  mass(.068,0,.602,.117,.137,.124,'#39517c',7);
  for(const s of sides){
   gem(.173,s*.048,.616,.021,.017,.034,'#ffffff');
   rod([0,s*.119,.47],[.071,s*.256,.33+.048*sin(time*3+s)],.068,.029,color);
  }
  mass(0,0,.396,.127,.176,.179,color);
 }
 for(let i=0;i<3;i++){
  const p=j=>{
   const t=i*tau/3+time*2-j*.37,r=orb?.255:.155-j*.019;
   return [cos(t)*r-j*(orb?0:.028),sin(t)*r,orb?.48+sin(t*2)*.086:.364-j*.059];
  };
  for(let j=0;j<5;j++)veil.rod(p(j),p(j+1),.01*(6-j),.01*(5-j),i===0?rim:color,4);
  gem(...p(0),.029,.029,.047,rim,4);
 }
}
export function townsfolk(mesh,p,steps,phase,span,axes,female,hue,hair,face){
 const {gem,rod}=facets(mesh,([x,y,z])=>p(y,x,z));
 rod([0,0,.322],[0,0,.654],female?.139:.124,female?.142:.178,hue,5);
 gem(0,0,.764,.11,.108,.151,face,5);
 gem(-.022,0,.825,.114,.121,.115,hair,5);
 if(female)gem(-.092,0,.74,.069,.101,.149,hair,5);
 for(const [i,s] of steps.entries()){
  const stride=sin(phase+i*Math.PI)*span;
  rod([0,s,.36],[stride*axes.fore,s+stride*axes.side,.026],.071,.046,bark,4);
  rod([0,s*2,.609],[-stride*axes.fore,s*2,.397],.052,.039,hue,4);
 }
}

const inks={F:'#ff7742',W:'#49cef4',A:'#cbf7ee',E:'#dda05a',M:'#dcadfa'};
export function sigil(mesh,row,h,age){
 const u=age/(row.lifetime||.85);
 if(!(u>=0&&u<1))return;
 const letters=Array.from(row.artElements??row.letters??[]).filter(e=>Object.hasOwn(inks,e)).slice(0,3);
 if(!letters.length)letters.push('M');
 const tier=Math.min(5,Math.max(1,Number(row.tier)||1));
 const fizzle=row.signature==='fizzle',impact=row.mode==='impact',lift=impact?.062:.59;
 const at=frame(row.x,row.y,h+lift,row.angle??0,fizzle?.41:.83+tier*.055);
 const {gem,tri}=facets(mesh,at,Math.min(1,(1-u)*2));
 const radius=(impact?.5:.28)*(1-(1-u)**3),count=(4+tier)*letters.length;
 for(let i=0;i<count;i++){
  const e=letters[i%letters.length],ink=fizzle?'#aba4b2':inks[e],t=i*tau/count+(e==='A'?6:1.7)*u;
  const x=radius*cos(t),y=radius*sin(t),z=sin(Math.PI*u);
  const a=impact||row.radial?[x,y,z*.19]:[.437+u*.49,y,x];
  if(e==='F'||e==='E'){
   gem(...a,e==='E'?.062:.031,.039,(e==='F'?.155:.081)*z+.009,ink,4,t);
   if(e==='F')gem(a[0],a[1],a[2]-.017,.02,.024,.059,'#ffdf7c',4,t);
  }else{
   const b=impact||row.radial?[radius*cos(t-.66),radius*sin(t-.66),z*.138]:[a[0]-.079,radius*sin(t-.74),radius*cos(t-.74)];
   tri(a,b,[a[0],a[1]+.03,a[2]+.053],ink);
   gem(...a,.032,.032,e==='W'?.066:.028,'#e4ffff',4);
  }
 }
}
export function missile(mesh,o,h,time){
 const {mass,gem,rod}=facets(mesh,frame(o.x,o.y,h,Math.atan2(o.vy??0,o.vx??1)));
 if(o.siege){mass(0,0,0,.139,.124,.129,'#7e7465',7,time*5);return;}
 const spit=o.spit||o.w?.spit,k=spit==='blue'?'#78caff':spit==='orange'?'#ff9b43':spit?'#92bf56':'#bd91fe';
 gem(0,0,0,.127,.075,.075,k,7,time*9);
 rod([0,0,0],[-.284,0,0],.054,0,spit?'#dae27c':'#e5d5fe');
 for(let i=0;i<3;i++)gem(-.125,.079*cos(time*7+i*2),.079*sin(time*7+i*2),.061,.021,.023,k,4);
}
