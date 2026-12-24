// Native low-poly regalia derived from the supplied character reference set.
// Clothing and visual identifiers do not grant armor, ammo or a weapon.
export const ORC_REGALIA=Object.freeze({
 melee:Object.freeze({title:'Melee',cloth:'#624a39',deep:'#3f3630',edge:'#bac0b3',fur:'#786758',skin:'#789451',width:1.13,boot:'#51463b'}),
 ranged:Object.freeze({title:'Ranged',cloth:'#596641',deep:'#454934',edge:'#b38b5e',fur:'#ab9879',skin:'#829655',width:.96,boot:'#614832'}),
 magic:Object.freeze({title:'Mage',cloth:'#5d493f',deep:'#43392f',edge:'#d6caaa',fur:'#887366',skin:'#829265',width:.96,boot:'#53423a'})
});
const forms={
 Goblin:{height:.58,width:1.04,skin:'#849d4f',body:'#806845'},
 Orc:{height:1.16,width:1.22,skin:'#78904e',body:'#783e38'},
 Ogre:{height:1.48,width:1.36,skin:'#9a9463',body:'#786751'},
 'Stone Giant':{height:1.89,width:1.60,skin:'#858b80',body:'#6a6960'},
 Hobgoblin:{height:1.05,width:1.07,skin:'#ae7758',body:'#76604f'},
 Bugbear:{height:1.49,width:1.36,skin:'#916b48',body:'#674e3c'}
};
const formNames=Object.fromEntries(Object.keys(forms).map(name=>[name.toLowerCase(),name]));
export function hostileBodyArt(o){
 const form=o?.hostileForm??o?.warKind??String(o?.creature??'').match(/^(Stone Giant|Bugbear|Hobgoblin|Goblin|Ogre|Orc)\b/i)?.[1];
 const k=Object.hasOwn(forms,form)?form:formNames[String(form).toLowerCase()];
 if(!Object.hasOwn(forms,k))return null;
 const body={kind:k,...forms[k]};
 if(k==='Orc'){
  const id=String(o.id??o.name??'');
  const forest=o.skinVariant==='green'||o.skinVariant!=='olive'&&
   [...id].reduce((sum,c)=>(sum*31+c.charCodeAt(0))>>>0,0)%3!==1;
  if(forest)body.skin='#578d45';
 }
 return body;
}
export function chieftainArt(o){
 if(!o?.chieftain||o.warKind!=='Orc'&&!/^Orc\b/i.test(o.creature??''))return null;
 const k=Object.hasOwn(ORC_REGALIA,o.chieftainClass)?o.chieftainClass:'magic';
 return {class:k,...ORC_REGALIA[k],skin:hostileBodyArt(o)?.skin??ORC_REGALIA[k].skin};
}
const cape={
 melee:['#574739','#706053'], ranged:['#4b5034','#696347'],magic:['#71383c','#9f4b44']
};
export function addKinDetail(mesh,body,{p,box,joint,lean}){
 if(!body)return;
 if(body.kind==='Stone Giant'){
  for(const side of [-1,1]){
   joint(side*.20,lean+.01,.59,.105,.078,.064,.067,.12,'#73776e',5);
   mesh.tri(p(side*.19,.084+lean,.66),p(side*.27,.026+lean,.74),p(side*.38,-.038+lean,.62),'#9b9c8e');
   mesh.tri(p(side*.18,.065+lean,.535),p(side*.25,.11+lean,.579),p(side*.28,.04+lean,.51),'#a39e8d');
   box(side*.039,.115+lean,.88,.059,.032,.039,'#525953',side*.15);
  }
  const cracks=[[-.13,.55,-.025,.578],[.033,.63,.085,.58],[-.07,.474,.022,.433]];
  for(const [a,z,b,h] of cracks)mesh.tri(p(a,.155+lean,z),p(b,.156+lean,h),p(b+.018,.147+lean,h-.052),'#4f554b');
 }else if(body.kind==='Bugbear'){
  for(const side of [-1,1]){
   joint(side*.203,lean-.011,.55,.11,.090,.066,.082,.17,'#5b4737',5);
   joint(side*.106,lean+.007,.901,.043,.038,.032,.027,.089,'#7a5b40',6);
   for(let i=0;i<4;i++){
    const x=side*(.10+i*.04);
    mesh.tri(p(x,.102+lean,.647),p(x+side*.040,.10+lean,.61),p(x+side*.016,.112+lean,.52-(i%2)*.021),'#8b6847');
   }
  }
  joint(0,.088+lean,.764,.069,.085,.060,.066,.058,'#b18457',6);
 }else if(body.kind==='Ogre'){
  for(const side of [-1,1])joint(side*.16,.02+lean,.586,.083,.085,.095,.079,.105,'#8a8458',6);
 }
}
export function addChieftainRegalia(mesh,art,{p,box,joint,lean,step=0,look}){
 if(!art)return;
 const cls=art.class,colors=cape[cls];
 const spike=(a,b,z,aa,bb,zz,tone)=>{
  const l=.044;
  mesh.tri(p(a-l,b,z),p(a+l,b,z),p(aa,bb,zz),tone);
  mesh.tri(p(a+l,b,z),p(a,b-l,z),p(aa,bb,zz),'#8f9589');
  mesh.tri(p(a,b-l,z),p(a-l,b,z),p(aa,bb,zz),'#a6ad9f');
 };
 const strap=(a,b,z,c,d,h,w,tone)=>{
  mesh.quad(p(a-w,b,z),p(a+w,b,z),p(c+w,d,h),p(c-w,d,h),tone);
 };
 const shag=(a,b,z,width,tone)=>{
  for(let j=0;j<4;j++){
   const i=a+width*(j/4-.5),k=width/4.0;
   mesh.tri(p(i,b,z),p(i+k*1.3,b-.023,z-.017),p(i+k*.6,b-.065,z-.115-(j%2)*.045),j%2?tone:art.deep);
  }
 };
 if(cls==='melee'){
  for(const side of [-1,1]){
   const large=side===-1?1.14:.85,a=side*.191;
   joint(a,lean+.028,.595,.087*large,.100*large,.111*large,.123*large,.065,art.deep,6);
   joint(a,lean+.028,.654,.107*large,.115*large,.067*large,.072*large,.069,'#777d73',6);
   box(a,.097+lean,.648,.154*large,.028,.039,'#b0b3a5',side*.08);
   for(let k=0;k<3;k++)spike(a+side*(k-1)*.047,.01+lean+k*.017,.707,a+side*(.036+(k-1)*.041),.003+lean+k*.025,.806-k*.022,art.edge);
   box(side*.23,.068+lean,.447,.092,.052,.079,'#676e65',side*.12);
   box(side*.23,.092+lean,.479,.106,.022,.019,'#a0a595');
  }
  shag(-.17,-.14+lean,.682,.29,art.fur);
  for(let r=0;r<3;r++)box(.039*(r-1),.154+lean*.4,.455+r*.044,.214+r*.040,.027,.027,r%2?'#82877a':'#646b62',.045);
  strap(-.15,.137+lean,.625,.122,.155,.404,.017,'#4f3b2c');
  box(.006,.154,.391,.100,.034,.064,'#9b8773');
  box(.006,.171,.402,.051,.013,.038,'#55514a');
  for(const side of [-1,1])joint(side*.062,.121+lean,.790,.014,.014,.007,.008,.094,'#e5d6b1',4);
 }else if(cls==='ranged'){
  for(const side of [-1,1]){
   joint(side*.168,lean-.011,.594,.072,.083,.052,.066,.10,art.fur,6);
   shag(side*.114,-.042+lean,.678,.19,'#baaa87');
   box(side*.215,.067+lean,.454,.097,.028,.081,'#6d5037',side*.15);
  }
  strap(-.18,.092+lean,.655,.106,.149,.409,.026,'#684a35');
  strap(.163,.105+lean,.637,-.109,.139,.428,.018,'#99704a');
  box(.039,.162+lean,.467,.065,.023,.051,'#c69f62',-.10);
  // The quiver is a costume detail. Arrows are drawn only if stock is visible.
  joint(.156,-.192+lean,.48,.056,.046,.071,.055,.315,'#61412e',6);
  joint(.157,-.192+lean,.776,.070,.055,.072,.060,.042,'#a17d51',6);
  joint(.157,-.192+lean,.817,.047,.040,.045,.038,.008,'#302a23',6);
  if(look?.weapon==='bow'&&look.pack?.arrows>0)
   for(let i=0;i<Math.min(4,look.pack.arrows);i++)box(.127+i*.018,-.195+lean,.81,.009,.012,.089+i*.019,'#ba9e77',.15);
  joint(0,-.045+lean,.893,.110,.113,.069,.071,.080,'#666449',7);
  box(0,.105+lean,.897,.177,.035,.029,'#9a8864');
 }else{
  for(const side of [-1,1]){
   joint(side*.157,lean-.023,.596,.072,.082,.051,.056,.13,art.fur,6);
   shag(side*.147,-.057+lean,.683,.18,'#99836b');
   strap(side*.145,.098+lean,.652,side*.047,.160,.443,.012,'#906e50');
   box(side*.219,.067+lean,.456,.092,.027,.080,'#70503d',side*.14);
   box(side*.218,.085+lean,.476,.106,.018,.022,'#b8a17f');
  }
  // Matte bone face pieces with dark recessed eyes and a split jaw.
  joint(0,.112+lean,.828,.039,.084,.029,.082,.101,art.edge,6);
  joint(0,.158+lean,.775,.019,.058,.020,.059,.055,'#b4a58b',6);
  for(const side of [-1,1]){
   box(side*.043,.145+lean,.859,.042,.017,.028,'#44382c',side*.052);
   box(side*.057,.144+lean,.798,.052,.020,.020,'#eee0ba',side*.12);
   spike(side*.074,.081+lean,.909,side*.139,.044+lean,.989,'#cabb9b');
  }
  box(0,.155+lean,.825,.022,.017,.020,'#514637');
  for(let i=-2;i<=2;i++)box(i*.018,.174+lean,.783,.011,.012,.023,'#e8d9b8');
  joint(0,.160+lean,.485,.018,.042,.022,.032,.053,'#dfcf9c',5);
 }
 const hem=cls==='magic'?.185:cls==='melee'?.363:.32,half=cls==='magic'?.218:.174;
 const swing=step*(cls==='magic'?1.25:.58);
 for(let i=0;i<(cls==='magic'?5:4);i++){
  const n=cls==='magic'?5:4,t=i/n,u=(i+1)/n;
  const a=-half+t*2*half,b=-half+u*2*half,tail=hem+((i+1)%3)*.037;
  const A=p(a*.76,-.130+lean,.699),B=p(b*.76,-.131+lean,.688),C=p(b+swing,-.236+swing*.5,tail),D=p(a+swing,-.243+swing*.5,hem+(i%2)*.044);
  mesh.quad(A,B,C,D,colors[i%2]);mesh.quad(D,C,B,A,colors[(i+1)%2]);
 }
}
export function drawClassicChief(ctx,art,x,y,r,{back=false,leanX=0,leanY=0,body=null}={}){
 if(!art&&!body)return;
 ctx.save();ctx.translate(x+leanX,y+leanY);ctx.scale(r,r);
 const poly=(points,color)=>{ctx.beginPath();for(let i=0;i<points.length;i++)ctx[i?'lineTo':'moveTo'](...points[i]);ctx.closePath();ctx.fillStyle=color;ctx.fill();};
 const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
 const el=(x,y,w,h,color)=>{ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();};
 if(!art){
  if(!back&&body.kind==='Stone Giant'){poly([[-.42,-.84],[-.20,-1.02],[0,-.85],[-.18,-.74]],'#b2ae9c');poly([[.12,-.16],[.34,-.22],[.23,.15],[.17,.06]],'#414a43');}
  if(!back&&body.kind==='Bugbear'){el(-.37,-.82,.139,.16,'#6a4d36');el(.37,-.82,.139,.16,'#6a4d36');el(0,-.46,.21,.13,'#ba936c');}
  ctx.restore();return;
 }
 if(back){
  const [dark,bright]=cape[art.class],long=art.class==='magic';
  poly([[-.50,-.22],[.46,-.26],[.81,.43],[.53,long?1.02:.71],[.14,long?.88:.62],[-.11,long?1.12:.68],[-.44,.79],[-.77,.57]],dark);
  poly([[-.35,-.19],[-.19,-.22],[.04,.30],[.11,long?1.01:.69],[-.30,.73]],bright);
  if(art.class==='ranged'){poly([[.36,-.95],[.61,-.83],[.47,.68],[.27,.51]],'#6c4a34');el(.49,-.88,.15,.075,'#c39862');}
 }else if(art.class==='melee'){
  for(const sign of [-1,1]){
   el(sign*.60,-.12,.28,.23,'#657069');el(sign*.63,-.17,.24,.14,'#a0a69c');
   for(let i=0;i<3;i++){const u=sign*(.46+i*.13);poly([[u-.06,-.21],[u+.057,-.20],[u+sign*.069,-.51+i*.042]],art.edge);}
   poly([[sign*.21,-.48],[sign*.32,-.47],[sign*.29,-.79]],'#e9d6a8');
  }
  for(let j=0;j<3;j++)rect(-.35+j*.04,-.024+j*.10,.65-j*.06,.04,j%2?'#a0a399':'#727c72');
  rect(-.13,.32,.25,.09,'#aa8c69');
 }else if(art.class==='ranged'){
  for(const sign of [-1,1])el(sign*.48,-.18,.23,.13,art.fur);
  poly([[-.46,-.24],[-.30,-.25],[.39,.36],[.28,.42]],'#b18a5c');
  rect(-.20,-.92,.40,.061,'#9e8b65');rect(.23,.26,.107,.096,'#e2b87d');
 }else{
  for(const sign of [-1,1])el(sign*.48,-.16,.23,.145,art.fur);
  poly([[-.34,-.85],[-.05,-.99],[.28,-.88],[.33,-.60],[.21,-.38],[-.15,-.36],[-.30,-.60]],'#dbcda8');
  el(-.13,-.70,.104,.055,'#483c33');el(.14,-.70,.104,.055,'#483c33');
  poly([[-.045,-.51],[0,-.64],[.075,-.52]],'#56483b');
  for(let i=0;i<4;i++)rect(-.126+i*.067,-.45,.046,.13,'#f0dfbc');
  el(0,.13,.11,.09,'#e0d0a8');el(0,.104,.038,.018,'#544634');
 }
 ctx.restore();
}
