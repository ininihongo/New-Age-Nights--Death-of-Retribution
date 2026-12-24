// Real, craftable class implements. Each has a stock item, a physical
// mass/footprint and one shared local-space model for inventory, grip, flight
// and ground drops. No generic sword/arrow proxy enters the custody ledger.
export const CLASS_PROPS=Object.freeze({
 classBladeOil:Object.freeze({name:'Blade coating oil',mass:18,stack:6,recipe:['classBladeOil','Blade coating oil',8,'bakehouse','Prepare a fictional oil coating for metal blades',{meat:1,bottle:1},1,8]}),
 classAirTank:Object.freeze({name:'Charged breathing reservoir',mass:340,stack:1,grid:[2,3],recipe:['classAirTank','Charged breathing reservoir',24,'smith','Craft and enchant a wearable air reservoir',{ironBar:3,ironFittings:2,hide:1,crystal:1},1,14]}),
 classAirTankEmpty:Object.freeze({name:'Empty breathing reservoir',mass:340,stack:1,grid:[2,3]}),
 classOar:Object.freeze({name:'Carved ferryman oar',mass:175,stack:1,grid:[3,1],recipe:['classOar','Carved ferryman oar',11,'joinery','Carve a broad paddle and reinforce its grip',{wood:2,plank:1,strap:1},1,10]}),
 classGrapplePole:Object.freeze({name:'Hooked courier grapple pole',mass:130,stack:1,grid:[2,3],recipe:['classGrapplePole','Hooked courier grapple pole',14,'joinery','Fit a hooked metal head to a long pole',{plank:2,ironFittings:2,fiber:1},1,9]}),
 classMechanicalJaw:Object.freeze({name:'Articulated mechanical jaw',mass:115,stack:1,grid:[2,2],recipe:['classMechanicalJaw','Articulated mechanical jaw',16,'smith','Shape a hinged construct jaw',{ironFittings:3,ironBar:1},1,11]}),
 classWindingKey:Object.freeze({name:'Construct winding key',mass:34,stack:1,recipe:['classWindingKey','Construct winding key',9,'smith','Forge a winding key for constructs',{ironFittings:2},1,7]}),
 classBrassRib:Object.freeze({name:'Brass rib plating',mass:245,stack:1,grid:[2,2],recipe:['classBrassRib','Brass rib plating',15,'smith','Shape interlocking rib plates from foundry ore',{ore:2,ironFittings:2,strap:1},1,12]}),
 classCoffinRam:Object.freeze({name:'Portable coffin ram',mass:560,stack:1,grid:[3,2],recipe:['classCoffinRam','Portable coffin ram',26,'joinery','Reinforce an empty coffin for a siege ram',{plank:5,ironFittings:2,strap:1},1,14]}),
 classSealGavel:Object.freeze({name:'Iron-bound seal gavel',mass:135,stack:1,grid:[2,1],recipe:['classSealGavel','Iron-bound seal gavel',17,'joinery','Carve and reinforce the magistrate’s seal gavel',{wood:1,ironFittings:2},1,9]}),
 classBrokenSpokeClub:Object.freeze({name:'Broken wheel-spoke club',mass:115,stack:1,grid:[2,1]}),
 classSpokeClub:Object.freeze({name:'Iron-bound wheel-spoke club',mass:115,stack:1,grid:[2,1],recipe:['classSpokeClub','Iron-bound wheel-spoke club',11,'joinery','Reinforce a broken wheel spoke',{wood:1,ironFittings:1},1,7]}),
 classBlackRibbon:Object.freeze({name:'Black mourning ribbon',mass:3,stack:8,recipe:['classBlackRibbon','Black mourning ribbon',3,'loomhouse','Tie a strip of black mourning cloth',{dyedCloth:1,fiber:1},2,6]}),
 classMailbag:Object.freeze({name:'Reinforced courier mailbag',mass:145,stack:1,grid:[2,2],recipe:['classMailbag','Reinforced courier mailbag',12,'tannery','Reinforce and close a courier parcel satchel',{hide:2,strap:1,cloth:1},1,10]}),
 classGateChain:Object.freeze({name:'Iron gate chain',mass:165,stack:1,grid:[2,2],recipe:['classGateChain','Iron gate chain',14,'smith','Forge a linked gate chain',{ironFittings:3,fiber:1},1,10]}),
 classBoneChain:Object.freeze({name:'Spine bone-chain',mass:135,stack:1,grid:[2,2],recipe:['classBoneChain','Spine bone-chain',14,'joinery','Link carved bone and iron fittings',{classBoneToss:3,ironFittings:2,fiber:1},1,10]}),
 classHarnessWhip:Object.freeze({name:'Leather harness whip',mass:48,stack:1,grid:[2,1],recipe:['classHarnessWhip','Leather harness whip',8,'tannery','Braid leather harness straps into a whip',{strap:2,leather:1},1,8]}),
 classSheetWhip:Object.freeze({name:'Knotted linen whip',mass:40,stack:1,grid:[2,1],recipe:['classSheetWhip','Knotted linen whip',8,'loomhouse','Twist a linen whip',{cloth:2,fiber:1},1,8]}),
 classCompassFlail:Object.freeze({name:'Compass flail',mass:160,stack:1,grid:[2,2],recipe:['classCompassFlail','Compass flail',18,'smith','Assemble an engraved compass flail',{ironBar:1,ironFittings:2,plank:1},1,12]}),
 classBronzeBell:Object.freeze({name:'Bronze peal bell',mass:280,stack:1,grid:[2,2],recipe:['classBronzeBell','Bronze peal bell',24,'smith','Cast and mount a peal bell',{ore:2,ironFittings:1},1,12]}),
 classSwingingCenser:Object.freeze({name:'Swinging censer',mass:105,stack:1,grid:[2,1],recipe:['classSwingingCenser','Swinging censer',18,'smith','Assemble a chain censer',{ironBar:1,ironFittings:1,charcoal:1},1,10]}),
 classTravelCloak:Object.freeze({name:'Travel cloak',mass:95,stack:1,grid:[2,2],recipe:['classTravelCloak','Travel cloak',12,'loomhouse','Sew a full travel cloak with a fastening strap',{cloth:3,strap:1},1,8]}),
 classClothespin:Object.freeze({name:'Wooden clothespin',mass:4,stack:12,recipe:['classClothespin','Wooden clothespin',2,'joinery','Carve spring clothespins',{plank:1,ironFittings:1},8,6]}),
 classHubcap:Object.freeze({name:'Iron hubcap disc',mass:85,stack:1,recipe:['classHubcap','Iron hubcap disc',15,'smith','Hammer rimmed hubcap discs',{ironBar:1,charcoal:1},2,9]}),
 classVenomSalve:Object.freeze({name:'Graft healing salve',mass:12,stack:6}),
 classHealingPotion:Object.freeze({name:'Healing potion',mass:18,stack:6,recipe:['classHealingPotion','Healing potion',18,'bakehouse','Prepare a restorative infusion',{bottle:1,huckleberry:2,crystal:1},1,8]}),
 classBoneToss:Object.freeze({name:'Carved throwing bone',mass:18,stack:6,recipe:['classBoneToss','Carved throwing bone',4,'joinery','Recover and carve a bone from a butchered cut',{meat:1},1,6]}),
 classSinewTether:Object.freeze({name:'Sinew-tether needle',mass:16,stack:4,recipe:['classSinewTether','Sinew-tether needle',8,'tannery','Bind a sinew-tether needle',{hide:1,fiber:2,ironFittings:1},1,9]}),
 classPitchPot:Object.freeze({name:'Pitch pot',mass:28,stack:4,recipe:['classPitchPot','Pitch pot',8,'pottery','Seal a fantasy pitch mixture in pottery',{pot:1,wood:1,charcoal:1},1,8]}),
 classEmbalmingFlask:Object.freeze({name:'Embalming flask',mass:20,stack:6,recipe:['classEmbalmingFlask','Embalming flask',8,'tannery','Brew a fictional embalming infusion',{bottle:1,tannin:1,ash:1},1,9]}),
 classMakeshiftShield:Object.freeze({name:'Makeshift shield',mass:320,stack:1,grid:[2,2],recipe:['classMakeshiftShield','Makeshift shield',12,'joinery','Brace an improvised wooden shield',{plank:2,strap:1},1,9]}),
 classVolatileOrb:Object.freeze({name:'Alchemist bomb',mass:21,stack:4,recipe:['classVolatileOrb','Alchemist bomb',22,'glassworks','Bind an enchanted volatile orb',{crystal:2,bottle:1},1,12]}),
 classGlassLance:Object.freeze({name:'Glass lance',mass:12,stack:6,recipe:['classGlassLance','Glass lance',12,'glassworks','Shape a fantasy glass dart',{glass:1,fiber:1},1,8]}),
 classShadowQuill:Object.freeze({name:'Shadow-pin quill',mass:8,stack:12,recipe:['classShadowQuill','Shadow-pin quill',4,'joinery','Bind iron-tipped quills',{feather:4,ironFittings:1},6,6]})
});
export function classPropKind(k){return typeof k==='string'&&Object.hasOwn(CLASS_PROPS,k)?k:null;}
export function classPropInBag(bag){
 const keys=Object.keys(bag??{}).filter(k=>bag[k]>0);
 return keys.length===1?classPropKind(keys[0]):null;
}
// Long axis is +z. Disc normal is +z. Face count is bounded: the same
// geometry can be projected directly in classic inventory/world rendering.
export function addClassPropModel(mesh,kind,at,{reach=0}={}){
 if(!classPropKind(kind))return false;
 const tri=(a,b,c,ink)=>mesh.tri(at(a),at(b),at(c),ink);
 const quad=(a,b,c,d,ink)=>{tri(a,b,c,ink);tri(a,c,d,ink);};
 const box=(x0,x1,y0,y1,z0,z1,col,side=col,top=col)=>{
  const a=[x0,y0,z0],b=[x1,y0,z0],c=[x1,y1,z0],d=[x0,y1,z0],e=[x0,y0,z1],f=[x1,y0,z1],g=[x1,y1,z1],h=[x0,y1,z1];
  quad(a,b,c,d,side);quad(e,h,g,f,top);quad(a,e,f,b,col);quad(b,f,g,c,side);quad(c,g,h,d,col);quad(d,h,e,a,side);
 };
 if(['classHarnessWhip','classSheetWhip','classCompassFlail','classBronzeBell','classSwingingCenser','classBoneChain','classGateChain'].includes(kind)){
  const leather=kind==='classHarnessWhip',linen=kind==='classSheetWhip'||leather,bell=kind==='classBronzeBell',flail=kind==='classCompassFlail',bone=kind==='classBoneChain',gate=kind==='classGateChain';
  box(-.029,.029,-.029,.029,-.10,.125,leather?'#49321f':linen?'#d5c6a6':'#785439','#5f4936');
  if(linen){const len=reach>0?Math.max(.35,reach):1.2,count=Math.min(56,Math.ceil((len-.125)/.09)),step=(len-.125)/count;for(let i=0;i<count;i++){const z=.125+i*step,x=Math.sin(i*.38)*.035;box(x-.027,x+.027,-.022,.022,z,z+step+.004,leather?(i%2?'#88623e':'#654329'):(i%2?'#c9b895':'#e2d2b3'),leather?'#423023':'#ad9a79');}return true;}
  const end=reach>0?Math.max(.2,reach-.17):bell?.37:flail?.72:bone?.89:1.02;
  for(let z=.12;z<end-.07;z+=.065){if(bone)box(-.035,.035,-.024,.024,z,z+.039,'#e3d4b3','#b9a784');else if(gate){box(-.033,.033,-.015,.015,z,z+.045,'#68777f','#404a50');box(-.015,.015,-.032,.032,z+.03,z+.062,'#839398','#51616a');}else box(-.019,.019,-.016,.016,z,z+.041,'#7d8585','#535b5d');}
  if(gate){box(-.06,.06,-.025,.025,end-.03,end+.06,'#6d7d83','#465358');return true;}
  if(bone){box(-.04,.04,-.028,.028,end-.03,end+.06,'#d8c6a2','#a68a6c');for(const side of [-1,1])box(side*.055-.023,side*.055+.023,-.025,.025,end+.02,end+.17,'#e5d9bc','#a59576');return true;}
  const ring=(j,r,z)=>[r*Math.cos(j*Math.PI/5),r*Math.sin(j*Math.PI/5),z];
  const color=bell?'#bd9250':flail?'#859a9a':'#b49d76';
  for(let i=0;i<10;i++){
   const z=end,b=bell?.07:.10,r=bell?.145:.11;
   quad(ring(i,b,z),ring(i+1,b,z),ring(i+1,r,z+.15),ring(i,r,z+.15),color);
   tri(ring(i,r,z+.15),ring(i+1,r,z+.15),[0,0,z+.17],i%2?'#735b3f':color);
   if(flail)tri(ring(i,r,z+.15),ring(i+1,r,z+.15),ring(i,.19,z+.20),'#aabbba');
  }
  if(bell)box(-.022,.022,-.022,.022,end+.14,end+.22,'#6d5840');
  return true;
 }
 if(kind==='classGrapplePole'){
  box(-.018,.018,-.018,.018,-.23,1.08,'#a78054','#685037');
  box(-.028,.028,-.028,.028,1.03,1.13,'#788286','#59656e');
  for(let i=0;i<6;i++){const a=i*Math.PI/10,b=(i+1)*Math.PI/10,center=.12,r=.12;quad([center+r*Math.cos(a),-.019,1.10+r*Math.sin(a)],[center+r*Math.cos(b),-.019,1.10+r*Math.sin(b)],[center+(r-.038)*Math.cos(b),.019,1.10+(r-.038)*Math.sin(b)],[center+(r-.038)*Math.cos(a),.019,1.10+(r-.038)*Math.sin(a)],'#a9b4b4');}
  return true;
 }
 if(kind==='classMechanicalJaw'){
  for(const j of [-1,1]){box(-.10,.10,j*.06-.018,j*.06+.018,-.09,.13,'#849095','#525b63');for(let i=0;i<4;i++){const x=-.08+i*.052;tri([x-.015,j*.041,.06],[x+.015,j*.041,.06],[x,j*.012,.075],'#c3ced0');}}
  for(const x of [-.104,.104])box(x-.027,x+.027,-.073,.073,-.10,-.067,'#676f75','#4e5157');return true;
 }
 if(kind==='classWindingKey'){
  box(-.02,.02,-.02,.02,-.11,.09,'#829091','#4a5559');box(-.07,.07,-.018,.018,.06,.10,'#b0bbb9','#697577');
  for(const j of [-1,1])box(j*.057-.014,j*.057+.014,-.018,.018,.09,.15,'#a8b0ac','#657178');return true;
 }
 if(kind==='classBrassRib'){
  for(let j=0;j<4;j++){const z=-.16+j*.10;for(let i=0;i<8;i++){const a=(i/8)*Math.PI,b=((i+1)/8)*Math.PI,r=.15;quad([r*Math.cos(a),r*Math.sin(a),z],[r*Math.cos(b),r*Math.sin(b),z],[r*Math.cos(b),r*Math.sin(b),z+.065],[r*Math.cos(a),r*Math.sin(a),z+.065],i%2?'#bc9457':'#9e7843');}}
  for(const x of [-.14,.14])box(x-.016,x+.016,-.018,.018,-.19,.19,'#684b32','#4f3928');return true;
 }
 if(kind==='classAirTank'||kind==='classAirTankEmpty'){
  const steel=kind==='classAirTank'?'#91a6a2':'#676f72';
  box(-.105,.105,-.095,.095,-.31,.29,steel,'#47585c','#bcc9c5');
  box(-.080,.080,-.073,.073,.29,.345,'#ac956a','#7c6544');
  box(-.064,.064,-.058,.058,.345,.39,'#777d6c','#48534e');
  for(const z of [-.22,.15])box(-.116,.116,-.107,.107,z,z+.035,'#5f4b35','#493a2c');
  return true;
 }
 if(kind==='classOar'){
  box(-.021,.021,-.025,.025,-.38,.35,'#a3784c','#755234');
  box(-.035,.035,-.031,.031,-.19,-.04,'#67472f','#503522');
  box(-.082,.082,-.023,.023,.34,.77,'#bb9567','#7e5e3d','#d0ad79');
  box(-.065,.065,-.021,.021,.77,.82,'#bc9465','#85613e');return true;
 }
 if(kind==='classCoffinRam'){
  // Hollow tapered coffin with separate lid, iron head band and straps.
  box(-.14,.14,-.09,.09,-.40,.44,'#775135','#543b29','#99764f');
  box(-.17,.17,-.105,.105,-.34,-.04,'#9b734d','#63492d');
  for(let z=-.34;z<.47;z+=.24)box(-.165,.165,-.112,.112,z,z+.052,'#6d797b','#3f4a50');
  box(-.13,.13,-.095,.095,.43,.56,'#8b9594','#566063');
  box(-.06,.06,-.158,-.102,-.19,.08,'#604229','#4b3523');
  return true;
 }
 if(kind==='classSealGavel'){
  box(-.025,.025,-.026,.026,-.16,.40,'#78563a','#553c2a');box(-.16,.16,-.055,.055,.35,.49,'#88613d','#5d412c','#ba925c');for(const x of [-.15,.10])box(x,x+.05,-.063,.063,.34,.50,'#667477','#414e50');box(-.035,.035,-.061,-.055,.39,.45,'#d2a45c','#9a793f');return true;
 }
 if(kind==='classBrokenSpokeClub'){
  box(-.025,.025,-.026,.026,-.14,.16,'#a77b50','#795432');box(-.05,.05,-.038,.038,.15,.31,'#977044','#604529','#e0b481');
  box(-.057,.057,-.046,.046,.25,.305,'#69767a','#384950');box(-.086,-.046,-.035,.035,.34,.52,'#99764f','#63492d','#d6ad7a');return true;
 }
 if(kind==='classSpokeClub'){
  box(-.025,.025,-.026,.026,-.14,.16,'#a77b50','#795432');
  box(-.05,.05,-.038,.038,.15,.52,'#977044','#604529','#c49a68');
  for(const z of [.25,.42])box(-.057,.057,-.046,.046,z,z+.055,'#69767a','#384950');
  return true;
 }
 if(kind==='classBlackRibbon'){box(-.034,.034,-.005,.005,-.092,.087,'#25202b','#302835');box(-.041,.041,-.015,.015,-.015,.020,'#39323e');return true;}
 if(kind==='classMailbag'){
  box(-.12,.12,-.075,.075,-.045,.24,'#9f7145','#715037','#c4975f');
  box(-.13,.13,-.081,.081,.18,.25,'#795536','#5f432e','#b28a63');
  for(const x of [-.08,.08])box(x-.015,x+.015,-.087,-.073,-.035,.25,'#65492e','#483220');
  box(-.044,.044,-.092,-.075,.132,.17,'#bfa06b','#8b734e');
  box(-.06,.06,-.024,.024,-.13,-.025,'#795437','#563d2a');
  return true;
 }
 if(kind==='classMakeshiftShield'){
  // Four rough boards with visibly uneven edges, cross brace and leather
  // hand strap; a distinct physical shield, not a generic sword proxy.
  for(let i=0;i<4;i++){const x=-.19+i*.10,l=.24-(i===0||i===3?.035:0);box(x,x+.092,-l,l,-.021,.021,i%2?'#a57d4f':'#96724b','#684d33','#c29a64');}
  for(const y of [-.105,.105])box(-.20,.20,y-.023,y+.023,-.041,-.012,'#6d5036','#483524');
  box(-.075,.075,-.028,.028,-.085,-.035,'#73513c','#493827');
  return true;
 }
 if(kind==='classTravelCloak'){for(let j=0;j<5;j++){const a=-.25+j*.1,b=a+.1;quad([a*.68,-.018,.26],[b*.68,-.018,.26],[b,.045,-.29],[a,.045,-.29],j%2?'#526b75':'#617d86');quad([a,.045,-.29],[b,.045,-.29],[b*.68,-.018,.26],[a*.68,-.018,.26],'#42545e');}return true;}
 if(kind==='classClothespin'){
  for(const sign of [-1,1]){
   const x=sign*.019;
   box(x-.011,x+.011,-.013,.013,-.072,.072,'#b3905c','#86643c','#dcc08c');
   box(x-.011,x+.011,-.012,.012,.063,.090,'#c49c63','#9d794b','#e6c895');
  }
  // The actual spring wraps the central pin, not a painted stripe.
  for(let j=0;j<3;j++)for(let i=0;i<8;i++){
   const a=i*Math.PI/4,b=(i+1)*Math.PI/4,y=-.01+j*.009;
   quad([.04*Math.cos(a),y,.021*Math.sin(a)],[.04*Math.cos(b),y,.021*Math.sin(b)],
    [.04*Math.cos(b),y+.004,.021*Math.sin(b)],[.04*Math.cos(a),y+.004,.021*Math.sin(a)],'#6f7b80');
  }
  return true;
 }
 if(kind==='classHubcap'){
  const N=12;
  const ring=(i,r,z)=>[r*Math.cos(i*Math.PI*2/N),r*Math.sin(i*Math.PI*2/N),z];
  for(let i=0;i<N;i++){
   quad(ring(i,.18,-.008),ring(i+1,.18,-.008),ring(i+1,.165,.02),ring(i,.165,.02),i%2?'#9babb1':'#839197');
   quad(ring(i,.165,.02),ring(i+1,.165,.02),ring(i+1,.064,.057),ring(i,.064,.057),i%2?'#c1c9c8':'#a1adb0');
   tri(ring(i,.064,.057),ring(i+1,.064,.057),[0,0,.067],'#737d84');
   tri(ring(i,.18,-.008),ring(i+1,.18,-.008),[0,0,-.025],'#59656c');
  }
  for(const [x,y] of [[.10,.0],[-.10,0],[0,.10],[0,-.10]])box(x-.012,x+.012,y-.012,y+.012,.029,.047,'#d3d8d1','#859296');
  return true;
 }
 if(kind==='classVenomSalve'){
  box(-.046,.046,-.04,.04,-.028,.028,'#6d9c58','#527745','#b5c685');
  box(-.052,.052,-.046,.046,.026,.045,'#93805e','#655b47','#d3bd87');
  box(-.018,.018,-.041,-.039,-.016,.019,'#ebe5bf','#d2cfac');return true;
 }
 if(kind==='classHealingPotion'){
  // Flat-shaded faceted bottle with a distinct crimson infusion, glass
  // shoulder, short neck and cork. This model is shared by grip and drops.
  const ring=(i,r,z)=>[r*Math.cos(i*Math.PI/4),r*Math.sin(i*Math.PI/4),z];
  for(let i=0;i<8;i++){
   const j=i+1;quad(ring(i,.038,-.068),ring(j,.038,-.068),ring(j,.038,.026),ring(i,.038,.026),i%2?'#b74c68':'#d87583');
   quad(ring(i,.038,.026),ring(j,.038,.026),ring(j,.017,.061),ring(i,.017,.061),'#83bec4');
   quad(ring(i,.017,.061),ring(j,.017,.061),ring(j,.017,.088),ring(i,.017,.088),'#a8d2d1');
   tri(ring(i,.038,-.068),ring(j,.038,-.068),[0,0,-.068],'#6d9b9f');
  }
  box(-.017,.017,-.017,.017,.085,.103,'#9a7046','#755236','#c6a075');
  return true;
 }
 if(kind==='classBoneToss'){
  box(-.022,.022,-.018,.018,-.112,.112,'#d7c9a6','#b7a583','#efe1bf');
  for(const z of [-.12,.12])for(const x of [-.023,.023])box(x-.022,x+.022,-.031,.031,z-.027,z+.027,'#dfd0ac','#ac9a7a','#f0e3c6');
  return true;
 }
 if(kind==='classSinewTether'){
  const ring=(i,r,z)=>[r*Math.cos(i*Math.PI/6),r*Math.sin(i*Math.PI/6),z];
  for(let j=0;j<3;j++)for(let i=0;i<12;i++)quad(ring(i,.061,j*.014-.1),ring(i+1,.061,j*.014-.1),ring(i+1,.047,j*.014-.095),ring(i,.047,j*.014-.095),'#a88b60');
  box(-.009,.009,-.009,.009,-.05,.13,'#8c979d','#58636b');
  for(let j=0;j<4;j++){const t=j*Math.PI/2,u=(j+1)*Math.PI/2;tri([.016*Math.cos(t),.016*Math.sin(t),.1],[.016*Math.cos(u),.016*Math.sin(u),.1],[0,0,.17],'#cbd1d1');}
  return true;
 }
 if(['classPitchPot','classEmbalmingFlask','classVolatileOrb','classBladeOil'].includes(kind)){
  const orb=kind==='classVolatileOrb',pitch=kind==='classPitchPot',r=orb?.062:pitch?.065:.037;
  const colors=orb?['#9570d9','#c3a2ed','#5d398c']:pitch?['#69442e','#9c6a45','#392c26']:['#529d87','#84baa9','#305e53'];
  const ring=(i,r,z)=>[r*Math.cos(i*Math.PI/4),r*Math.sin(i*Math.PI/4),z];
  for(let i=0;i<8;i++){
   const j=i+1;quad(ring(i,r*.68,-.071),ring(j,r*.68,-.071),ring(j,r,.016),ring(i,r,.016),colors[i%2]);
   quad(ring(i,r,.016),ring(j,r,.016),ring(j,r*.38,.071),ring(i,r*.38,.071),colors[(i+1)%2]);
   tri(ring(i,r*.68,-.071),ring(j,r*.68,-.071),[0,0,-.071],colors[2]);
  }
  if(orb){for(let i=0;i<8;i++)tri(ring(i,r*.38,.071),ring(i+1,r*.38,.071),[0,0,.104],'#eadcfb');}
  else box(-r*.38,r*.38,-r*.38,r*.38,.070,.089,pitch?'#493c2c':'#ad8755',colors[2]);
  return true;
 }
 if(kind==='classGlassLance'){
  const ring=(i,r,z)=>[r*Math.cos(i*Math.PI/3),r*Math.sin(i*Math.PI/3),z];
  for(let i=0;i<6;i++){
   const j=i+1;quad(ring(i,.011,-.16),ring(j,.011,-.16),ring(j,.019,.085),ring(i,.019,.085),i%2?'#8ed2d5':'#b8e7dd');
   tri(ring(i,.019,.085),ring(j,.019,.085),[0,0,.23],i%2?'#7fb5c5':'#dbf8e9');
   tri(ring(i,.011,-.16),ring(j,.011,-.16),[0,0,-.18],'#657f82');
  }
  for(const sign of [-1,1])tri([0,0,-.16],[sign*.035,0,-.08],[0,0,-.045],'#90c9c6');
  return true;
 }
 // Feather with paired barbs and separate pointed iron tang.
 box(-.006,.006,-.006,.006,-.14,.11,'#837268','#594c42');
 for(const sign of [-1,1])for(let i=0;i<6;i++){
  const z=-.13+i*.03,w=.042*(1-Math.abs(i-2.5)/5);
  tri([0,0,z],[sign*w,0,z+.021],[0,0,z+.032],i%2?'#3f424e':'#666778');
 }
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2,b=(i+1)*Math.PI/2;
  tri([.013*Math.cos(a),.013*Math.sin(a),.085],[.013*Math.cos(b),.013*Math.sin(b),.085],[0,0,.17],i%2?'#c2c4ce':'#535c6a');
 }
 return true;
}
