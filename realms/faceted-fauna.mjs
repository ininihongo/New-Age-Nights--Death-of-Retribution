// Silhouette-driven models. Sections are hand-placed landmarks, never smoothed.
// Each row of a sagittal profile is [forward, lower edge, upper edge, half width].
import {frame,facets} from './frontier-art.mjs';
import {creatureFoot,limbContact,motionTraits} from './procedural-locomotion.mjs';
const signs=[-1,1],ink='#302536',ivory='#f9d9a3';
const mix=(a,b,t)=>a+(b-a)*t;
export function wash(k,light,t){
 return '#'+[1,3,5].map(i=>Math.round(mix(parseInt(k.slice(i,i+2),16),parseInt(light.slice(i,i+2),16),t)).toString(16).padStart(2,'0')).join('');
}
function tones(k){
 return [wash(k,'#ffcd83',.39),wash(k,'#ffad63',.21),k,wash(k,'#692443',.27),wash(k,'#361b38',.51)];
}
function sculpt(mesh,at){
 const f=facets(mesh,at);
 // Connect staggered, asymmetric loops with long triangles over the flank.
 function loft(rings,palette,rows){
  const n=rings[0].length;
  for(let i=1;i<rings.length;i++){
   const a=rings[i-1],b=rings[i];
   for(let j=0;j<n;j++){
    const h=(j+1)%n,p=rows[j],q=Math.min(4,p+((i+j)%3===0?1:0));
    if((i+j)&1){
     f.tri(a[j],b[j],b[h],palette[p]);f.tri(a[j],b[h],a[h],palette[q]);
    }else{
     f.tri(a[j],b[j],a[h],palette[q]);f.tri(a[h],b[j],b[h],palette[p]);
    }
   }
  }
  const a=rings[0],b=rings.at(-1);
  for(let i=1;i<n-1;i++){f.tri(a[0],a[i],a[i+1],palette[3]);f.tri(b[0],b[i+1],b[i],palette[2]);}
 }
 function spine(profile,k,side=0){
  loft(profile.map(([x,lo,hi,w])=>{
   const y=typeof side==='number'?side:side(x),z=t=>mix(lo,hi,t);
   return [[x,y,hi],[x,y+w*.8,z(.825)],[x,y+w,z(.49)],[x,y+.63*w,z(.118)],[x,y,lo],
    [x,y-.63*w,z(.118)],[x,y-w,z(.49)],[x,y-w*.8,z(.825)]];
  }),tones(k),[0,1,2,4,4,2,1,0]);
 }
 // Moving limbs, jaw, and neck use transverse sections, bottom to top.
 function upright(profile,k){
  loft(profile.map(([x,y,z,r,w])=>[[x+r,y,z],[x+r*.24,y-w,z],[x-r,y-w*.52,z],[x-r,y+w*.52,z],[x+r*.24,y+w,z]]),tones(k),[1,2,4,3,1]);
 }
 return {...f,spine,upright,loft};
}
const body={
 horse:[[-.505,.75,.946,.121],[-.326,.596,1.084,.214],[-.067,.624,1.016,.201],[.167,.56,1.057,.228],[.334,.562,1.088,.212],[.469,.695,.952,.106]],
 hound:[[-.454,.317,.481,.068],[-.302,.255,.561,.142],[-.095,.293,.519,.121],[.136,.197,.568,.17],[.286,.195,.617,.155],[.385,.302,.545,.096]],
 cattle:[[-.488,.438,.843,.14],[-.297,.374,.903,.241],[.016,.346,.876,.268],[.282,.325,.903,.255],[.448,.39,.734,.151]],
 goat:[[-.344,.355,.705,.084],[-.213,.359,.749,.156],[.083,.324,.735,.173],[.245,.329,.756,.143],[.344,.424,.661,.067]],
 sheep:[[-.391,.397,.665,.098],[-.252,.302,.785,.228],[-.048,.274,.796,.247],[.176,.282,.779,.238],[.354,.371,.653,.162]],
 pig:[[-.393,.211,.476,.125],[-.21,.168,.613,.218],[.084,.16,.639,.244],[.283,.183,.57,.201],[.408,.228,.469,.131]],
 tusk:[[-.398,.228,.504,.105],[-.206,.186,.619,.162],[.159,.167,.725,.231],[.323,.183,.648,.211],[.426,.202,.506,.124]],
 stinger:[[-.552,.31,.657,.123],[-.358,.32,.753,.202],[-.071,.345,.728,.157],[.21,.24,.79,.239],[.415,.308,.73,.149]],
 raptor:[[-.837,.278,.308,.012],[-.459,.356,.489,.063],[-.215,.311,.633,.156],[.019,.341,.618,.135],[.206,.422,.583,.091]],
 chicken:[[-.273,.437,.64,.086],[-.139,.344,.697,.171],[.064,.312,.69,.19],[.229,.394,.629,.116]]
};
export function gaitRise(phase,run,spring){
 return spring*((1-run)*.013*Math.sin(phase*2-.64)+run*(.033-.048*Math.sin(phase-.68)+.022*Math.cos(phase*2+1)));
}
export function animal(mesh,o,h,floor,yaw,m,time,k,coat,lower=0,snap=0){
 const horse=k==='horse',wolf=k==='hound',cat=k==='stinger',bird=k==='chicken',raptor=k==='raptor',
  ox=k==='cattle',goat=k==='goat',sheep=k==='sheep',pig=k==='pig'||k==='tusk',boar=k==='tusk';
 const traits=motionTraits(o),weight=Math.min(1,(o.stride??0)*2.6);
 const run=traits.run,quad=!bird&&!raptor,gallop=quad?run:0;
 const cadence=(horse?1.05:ox?1.18:wolf||cat?1.26:1.53)*traits.tempo;
 const phase=(o.gait??0)*cadence+traits.seed;
 const spring=weight*traits.effort*(horse?1.12:bird?.55:.84);
 // Load the hindquarters, extend through the spine, catch on the forelegs,
 // then collect the feet during the unsupported part of the stride.
 const heave=gaitRise(phase,run,spring);
 const pitch=spring*(.023+.151*gallop)*Math.cos(phase-1.08);
 const stretch=gallop*.088*Math.sin(phase-.65);
 const bodyPoint=([x,y,z])=>[x*(1+stretch),y+.022*spring*Math.sin(phase+.42)*z,z+heave+pitch*x];
 const at=frame(o.x,o.y,h,yaw,m),{spine,gem,rod,tri,upright:neck}=sculpt(mesh,p=>at(bodyPoint(p)));
 const {upright}=sculpt(mesh,at);
 const hide=wolf?'#667693':cat?'#c36239':horse?wash(coat,'#ae5030',.38):coat;
 const dark=wash(hide,'#2b1a36',.59),pale=wash(hide,'#ffdda7',.62);
 const beat=o.gait??0,sway=.063*Math.sin(time*3+beat+traits.seed)+.046*weight*Math.sin(phase-.62),fur=wolf||cat;
 spine(body[k],hide);
 if(wolf||horse||cat){
  const x=horse?.56:cat?.473:.409,z=(horse?1.255:cat?.769:.649)-lower+.027*spring*Math.sin(phase-.62)-snap*.46;
  const snout=horse?.286:cat?.191:.239;
  const hx=x+snap+lower*.31,l=horse?.142:.103;
  // The neck sinks forward as the head lowers to feed.
  spine([[x-.449,horse?.779:cat?.517:.387,horse?1.02:cat?.717:.536,l*.88],
   [x-.281,horse?.685:cat?.34:.211,Math.max(z+.015,horse?1.045:.587),l*1.51],
   [hx-.086,z-.193,z+.091,l*1.21],[hx+.043,z-.093,z+.063,l*.87]],hide);
  if(horse){
   spine([[.106,1,1.044,.019],[.251,.967,Math.max(1.088,z-.055),.071],[hx-.106,z-.025,z+.13,.052],[hx+.04,z+.074,z+.137,.025]],dark);
  }else{
   // A deep triangular bib and backward-pointing ruff make the canine neck readable in profile.
   const r=cat?'#923a37':pale;
   spine([[hx-.315,z-.222,z+.054,.067],[hx-.16,z-.385,z+.109,cat?.246:.166],[hx+.024,z-.171,z+.026,.115]],r);
   for(const s of signs)for(let i=0;i<(cat?4:2);i++){
    const a=z+.036-i*.077;
    rod([hx-.092,s*.113,a],[hx-.312,s*(cat?.219:.169),a-.138],cat?.109:.071,0,i%2?dark:r,4);
   }
  }
  const drop=horse?.178:.031,nose=hx+snout;
  spine([[hx-.108,z-.066,z+.078,l*.72],[hx+.007,z-.117,z+.124,l],[hx+.089,z-.087,z+.066,l*.86],
   [nose-.047,z-.063-drop,z+.039-drop,l*.559],[nose,z-.049-drop,z+.024-drop,l*.48]],hide);
  spine([[hx+.019,z-.107,z-.02,l*.891],[nose-.082,z-drop-.077-snap*.34,z-drop-.015-snap*.34,l*.63],[nose-.009,z-drop-.062-snap*.39,z-drop-.027-snap*.39,l*.41]],horse?dark:pale);
  gem(nose-.002,0,z-drop,.045,l*.546,.039,ink,5);
  for(const s of signs){
   const v=s*l;
   neck([[hx-.024,v*.64,z+.04,.074,.049],[hx-.067,v*.85,z+.139,.047,.035],[hx-(horse?.055:.117),v*1.12,z+(horse?.235:.208),.006,.005]],dark);
   tri([hx+.032,v*.61,z+.089],[hx-.019,v*1.09,z+.12],[hx-.054,v*1.04,z+.181],horse?'#c78b6b':'#d99278');
   gem(hx+.071,v*.898,z+.021,.026,.014,.019,ink,5);
   gem(hx+.079,v*.984,z+.023,.009,.006,.009,horse?ivory:'#ffc769',4);
   if(cat)rod([nose-.07,s*.062,z-.058],[nose-.049,s*.058,z-.182],.023,0,ivory,4);
  }
  if(horse){
   tri([hx+.05,-.044,z+.103],[hx+.058,.04,z+.103],[nose-.043,0,z-.125],ivory);
   neck([[-.646,sway,.29,.047,.058],[-.612,sway,.515,.101,.062],[-.555,0,.841,.073,.071],[-.409,0,.988,.056,.082]],dark);
  }else if(wolf){
   spine([[-.855,.111,.124,.007],[-.664,.132,.297,.085],[-.496,.276,.426,.093],[-.347,.381,.497,.065]],dark,x=>sway*(-x-.32)*3);
   gem(-.78,sway*1.38,.157,.109,.042,.046,pale,4);
  }else{
   const q=i=>[-.401-.26*Math.sin(i*.585),sway*i*.3,.561+i*.098];
   for(let i=0;i<6;i++)rod(q(i),q(i+1),.064-i*.004,.06-i*.004,dark,5);
   rod(q(6),[-.134,sway,1.023],.086,0,'#efb260',5);
  }
 }else if(bird||raptor){
  const x=(bird?.21:.312)+snap+lower*.3,z=(bird?.794:.725)-lower;
  spine([[.018,.468,.639,.091],[x-.055,z-.187,z+.067,.095],[x+.05,z-.083,z+.091,.084],[x+(bird?.101:.241),z-.049,z+.018,.048]],hide);
  if(bird){
   rod([x+.075,0,z],[x+.204,0,z-.03],.056,0,'#ecad35',4);
   for(let i=0;i<3;i++)gem(x-i*.034,0,z+.091,.04,.028,o.sex==='male'?.086:.047,'#cf4034',4);
   for(const j of [-1,0,1])rod([-.135,0,.552],[-.408,j*.096,.87-Math.abs(j)*.105],.086,0,'#3b5361',5);
  }
  for(const s of signs){
   gem(x+.034,s*.082,z+.018,.017,.012,.015,ink,4);
   if(bird)spine([[-.266,.496,.531,.01],[-.062,.398,.651,.072],[.133,.437,.566,.044]],dark,.137*s);
   else rod([.142,s*.082,.468],[.231,s*.161,.343],.037,.014,pale,4);
  }
 }else{
  const x=(pig?.385:ox?.478:.364)+snap+lower*.29,z=(pig?.405:ox?.781:goat?.835:.668)-lower;
  const w=ox||pig?.172:.121,u=x+(pig?.24:.189);
  spine([[x-.232,pig?.218:.416,ox?.861:pig?.562:.727,w*.88],[x-.011,z-.186,z+.135,w],[x+.091,z-.145,z+.102,w*.82],
   [u,z-.171,z-.038,w*.51]],sheep?'#715045':hide);
  if(pig||ox)spine([[u-.049,z-.18,z-.053,w*.594],[u+.031,z-.158,z-.05,w*.51]],boar?dark:'#cb7764');
  if(goat)rod([u-.068,0,z-.121],[u-.115,0,z-.296],.051,0,pale,5);
  if(boar)for(let i=0;i<4;i++)gem(.272-i*.088,0,.661-i*.026,.108,.047,.114,dark,4);
  for(const s of signs){
   gem(x+.077,s*w*.871,z+.009,.019,.014,.018,ink,4);
   rod([x-.049,s*w*.59,z+.042],[x-.106,s*w*1.65,z+(pig?.18:.071)],.068,0,dark,4);
   if(ox||goat){
    const bend=[x-.06,s*w*1.43,z+.161];
    rod([x,s*w*.59,z+.061],bend,.044,.028,ivory,5);
    rod(bend,[x-(goat?.19:.067),s*w*1.62,z+(goat?.311:.243)],.029,0,ivory,5);
   }
   if(boar)rod([u-.04,s*.091,z-.14],[u+.057,s*.124,z+.019],.029,0,ivory);
   if(ox)spine([[-.366,.55,.733,.012],[-.18,.456,.824,.081],[.017,.591,.79,.021]],pale,s*.191);
  }
  const tail=body[k][0];
  rod([tail[0]+.047,0,tail[2]-.033],[tail[0]-.077,sway,ox?.224:tail[2]+.041],.044,.018,dark);
 }
 // A shared hoof target drives the stifle, hock, fetlock and toe. No disconnected cylinders.
 const c=Math.cos(yaw),s=Math.sin(yaw);
 for(const side of signs)for(const end of bird||raptor?[-1]:signs){
  const hind=end<0,x=bird?0:raptor?-.106:horse?end*.321:ox?end*.293:fur?(hind?-.283:.217):end*.216;
  const y=side*(horse||ox?.142:bird?.063:pig?.119:.098);
  const hip=horse?.896:ox?.672:bird?.461:raptor?.504:pig?.389:cat?.618:wolf?.432:.521;
  const trailing=side!==traits.lead;
  // Four-beat walk to asymmetric gallop. Last toe-off at .78 leaves
  // a distinct suspension before the next hind strike.
  const walk=(trailing?.5:0)+(hind?0:.25);
  const strike=(trailing?0:.117)+(hind?0:.407);
  const offset=quad?-mix(walk,strike,gallop):side*.25;
  const foot=creatureFoot(o,(side>0?2:0)+Number(!hind),[o.x,o.y,floor],at([x,y,0]).slice(0,2),
    {offset,phaseOffset:traits.seed,stance:mix(.619,quad?.255:.36,run),scale:m,cadence,
     length:(horse?.154:.103)+run*.074,lift:(horse?.094:.065)*(1+run*1.53)*traits.effort,
     extension:run*(horse?.265:.182)});
  const dx=foot[0]-o.x,dy=foot[1]-o.y;
  const fx=(dx*c+dy*s)/m,fy=(dy*c-dx*s)/m,z=(foot[2]-h)/m;
  const ankle=z+(bird?.033:.054),size=horse||ox?1.18:bird?.54:raptor?.79:.91;
  const root=bodyPoint([x,y,hip*.927]),top=bodyPoint([x,y*.94,hip*1.142]);
  const hock=[mix(fx,root[0],.18)+(hind?-.06:.026)*size-z*.28,mix(fy,y,.2),ankle+hip*.22];
  const solve=limbContact(root,hock,hip*.33,hip*.354,[hind?1:-1,side*.11,0]);
  const knee=solve.knee;
  if(mesh.captureLimbs)mesh.captureLimbs[(hind?'leg':'arm')+side]=[at(root),at(knee),at([fx,fy,ankle])];
  const radius=(hind?.131:.094)*size;
  upright([[fx,fy,ankle,.028*size,.029*size],[...hock,.041*size,.033*size],
    [...knee,radius*.58,.056*size],[...root,radius,.091*size],
    [...top,radius*.67,.057*size]],hide);
  upright([[fx+.029*size,fy,z,.069*size,.049*size],[fx+.034*size,fy,z+.031,.061*size,.051*size],[fx,fy,ankle+.029,.029*size,.031*size]],bird?'#db8a38':dark);
 }
}

export function raider(mesh,p,k,lean,skin,cloth,chief,hood){
 const gob=k==='Goblin',wight=k==='Wight',stone=k==='Stone Giant',orc=k==='Orc',bear=k==='Bugbear',heavy=orc||bear||k==='Ogre';
 const at=([x,y,z])=>p(y,x+lean*Math.min(1,z*1.66),z);
 const {upright,rod,gem,tri,spine}=sculpt(mesh,at);
 const flesh=wight?'#aebbbc':skin,shadow=wash(flesh,'#241a31',.45),gold=stone?'#9bc6be':'#ebb565';
 const dark=wash(cloth,ink,.47),cap=gob?'#4b302d':orc?'#352538':stone?'#636c70':dark;
 // Broad shoulder girdle, narrow belt, flared hem and folded diagonal baldric.
 upright([[0,0,.303,.117,.178],[0,0,.382,.117,.139],[.006,0,.479,.106,.158],
  [.011,0,.611,.149,heavy?.269:.225],[.001,0,.676,.11,.207],[0,0,.708,.079,.116]],cloth);
 upright([[0,0,.366,.134,.159],[0,0,.422,.132,.156]],'#553531');
 gem(.137,0,.392,.024,.054,.045,gold,4);
 for(const s of signs){
  const y=s*.194;
  if(!chief)upright([[0,y,.538,.075,.086],[.009,y,.643,.102,.104],[-.008,y,.712,.064,.071]],s===1?dark:flesh);
  if(!chief&&s===1)for(let j=0;j<3;j++){
   const x=.078-j*.079;
   rod([x,y,.666],[x-.04,y*1.35,.746-j*.018],.034,0,stone?'#a3afa6':ivory,4);
  }
 }
 rod([.098,.133,.677],[.143,0,.555],.035,.032,'#694033',5);
 rod([.143,0,.555],[.092,-.12,.42],.032,.032,'#733f31',5);
 gem(.158,0,.563,.029,.038,.041,gold,4);
 const u=gob?.072:.042,f=gob?1.13:1;
 upright([[0,0,.629,.081,.088],[u,0,.793,.096,.094]],shadow);
 // Brow, cheekbone, jaw and nose break the light in separate planes.
 upright([[u+.033,0,.738,.076,.077*f],[u+.038,0,.792,.094,.103*f],[u+.02,0,.846,.098,.114*f],
  [u,0,.918,.112,.121*f],[u-.016,0,.976,.076,.091*f]],flesh);
 spine([[u+.079,.786,.894,.045],[u+.137,.806,.848,.034],[u+(gob?.194:.163),.808,.822,.019]],flesh);
 for(const s of signs){
  const v=s*f;
  gem(u+.101,.058*v,.849,.028,.045,.017,shadow,4);
  gem(u+.12,.058*v,.85,.011,.026,.008,wight?'#95efff':'#ffcf64',4);
  rod([u+.125,.011*v,.861],[u+.067,.121*v,.901],.022,.033,skin,4);
  if(!wight&&!stone){
   const tip=[u-.093,v*(gob?.268:.197),gob?.988:.948];
   rod([u,.078*v,.844],tip,.061,0,flesh,4);
   tri([u+.046,.11*v,.834],[u+.024,.114*v,.884],[u-.056,.205*v,.936],shadow);
   if(heavy||gob)rod([u+.121,.064*v,.765],[u+.146,.061*v,gob?.812:.848],heavy?.022:.011,0,ivory,5);
  }
  if(bear)rod([u-.011,.097*v,.852],[u-.031,.177*v,.699],.069,0,cap,5);
 }
 if(hood||wight){
  upright([[u-.089,0,.703,.087,.139],[u-.071,0,.912,.138,.161],[u-.052,0,.997,.071,.087]],wight?'#514475':dark);
 }else{
  upright([[u-.054,0,.894,.089,.116*f],[u-.017,0,.949,.122,.127*f],[u-.019,0,.995,.078,.055]],cap);
  for(let j=0;j<3;j++)rod([u+.03-j*.058,0,.963],[u-.071-j*.052,0,1.032-j*.029],.054,0,j===1?dark:cap,4);
 }
}
export function raiderArm(mesh,at,side,hand,skin,cloth,grip=null){
 const {rod,mass}=facets(mesh,p=>p);
 const shoulder=at(side*.194,0,.62),target=grip??at(...hand);
 const size=Math.hypot(...at(0,0,.62).map((v,i)=>v-at(0,0,.42)[i]))*5;
 const pole=at(side*.302,-.161,.354).map((v,i)=>v-shoulder[i]);
 const {knee:elbow,end:wrist}=limbContact(shoulder,target,.19*size,.213*size,pole);
 if(mesh.captureLimbs)mesh.captureLimbs['arm'+side]=[shoulder,elbow,wrist];
 const cuff=elbow.map((v,i)=>mix(v,wrist[i],.7));
 rod(shoulder,elbow,size*.081,size*.062,skin,6);
 rod(elbow,wrist,size*.068,size*.044,skin,6);
 rod(cuff,wrist,size*.067,size*.053,wash(cloth,ink,.48),6);
 mass(...wrist,size*.066,size*.061,size*.068,skin,6);
 return wrist;
}
export function carapace(mesh,o,h,floor,yaw,m,k,color,light,snap,feed){
 const spider=k==='spider',at=frame(o.x,o.y,h,yaw,m),{rod,gem,spine}=sculpt(mesh,at);
 const shade=wash(color,ink,.57),n=spider?4:3;
 spine([[-.449,.245,.334,.076],[-.245,.155,.528,.257],[-.022,.137,.416,.209],[.19,.144,.349,.158],[.345+snap,.161-feed*.071,.247,.091]],color);
 for(const s of signs){
  for(let i=0;i<n;i++){
   const x=(i-(n-1)/2)*.147;
   const start=at([x,.111*s,.243]),elbow=at([x*1.38,s*(spider?.345:.298),.462-.043*i]);
   const foot=creatureFoot(o,(s>0?n:0)+i,[o.x,o.y,floor],at([x*1.62,s*(spider?.489:.387),0]).slice(0,2),
      {scale:m,cadence:1.75,length:.091,lift:.067,offset:(i%2+(s>0?1:0))%2*.5});
   const world=facets(mesh,p=>p);
   world.rod(start,elbow,.046*m,.035*m,color,4);world.rod(elbow,foot,.039*m,.009*m,shade,4);
   gem(x,s*.111,.424-i*.026,.117,.125,.078,i%2?color:light,5);
  }
  rod([.296+snap,s*.071,.223],[.429+snap,s*.129,.091],.051,0,ivory,4);
  for(let i=0;i<(spider?3:1);i++)gem(.321+snap,s*(.041+i*.031),.248-feed*.071,.027,.018,.022,'#ffd460',5);
 }
}

export function kinLimb(mesh,root,foot,u,v,pole,width,skin,sole,boot,hand=false){
 const {rod,mass}=facets(mesh,p=>p);
 const target=[foot[0],foot[1],foot[2]+sole];
 const {knee,end}=limbContact(root,target,u,v,pole);
 if(mesh.captureLimbs){
  const key=hand?'arm':'leg';
  mesh.captureLimbs[key+(mesh.captureLimbs[key+'-1']?1:-1)]=[root,knee,end];
 }
 const cuff=knee.map((x,i)=>mix(x,end[i],.72));
 rod(root,knee,width*.72,width*.48,skin,6);
 rod(knee,cuff,width*.56,width*.41,boot,6);
 rod(cuff,end,width*.46,width*.36,hand?skin:boot,5);
 if(hand)mass(...end,width*.46,width*.46,sole,skin,5);
 else{
  const tip=[end[0]+pole[0]*width*.84,end[1]+pole[1]*width*.84,end[2]-.008];
  rod(end,tip,sole,sole*.78,boot,6);
  rod(knee,knee.map((x,i)=>mix(x,end[i],.17)),width*.61,width*.62,wash(boot,'#f9ae62',.33),6);
 }
 return end;
}
