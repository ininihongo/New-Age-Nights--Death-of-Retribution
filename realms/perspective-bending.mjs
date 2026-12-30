// Camera knowledge belongs to one physical character. Camera choices never
// change world position, fog, collision, exploration or authoritative sight.
import {hash} from './world.mjs';
import {civicRankLevel,civicRankSpecial} from './civic-ranks.mjs';
const perspectiveDefaults=['classic','orthographic'];
export const PERSPECTIVE_SYMBOLS=Object.freeze(['N','E','S','W']);
export const PERSPECTIVE_MODES=Object.freeze([
 {id:'classic',name:'Classic 2D',tier:0,kind:'view',level:1,perception:1,intelligence:1,description:'Classic overhead view.'},
 {id:'orthographic',name:'Orthographic 3D',tier:0,kind:'view',level:1,perception:1,intelligence:1,description:'The familiar angled relief view.'},
 {id:'top-down',name:'Vertical Top-down 3D',tier:1,kind:'view',level:3,perception:3,intelligence:2,description:'A vertical view of your own surroundings.'},
 {id:'third-person',name:'Third-person',tier:2,kind:'view',level:6,perception:5,intelligence:4,description:'A close perspective behind your own character.'},
 {id:'first-person',name:'First-person',tier:3,kind:'view',level:10,perception:7,intelligence:5,description:'Experience the same world through your own eyes.'},
 {id:'perspective-bender',name:'Perspective Bender',tier:4,kind:'magic',level:15,perception:8,intelligence:12,description:'Temporarily offer a known viewpoint or disorient a visible hostile. Extremely rare mastery.'}
]);
const perspectiveLookup=new Map(PERSPECTIVE_MODES.map(r=>[r.id,r]));
const perspectiveAdvanced=PERSPECTIVE_MODES.filter(r=>r.kind==='view'&&r.tier>0).map(r=>r.id);
const perspectiveFromId=id=>typeof id==='string'?perspectiveLookup.get(id):null;
const perspectiveOk=(message='',extra={})=>({ok:true,message,...extra});
const perspectiveBad=message=>({ok:false,message});
const perspectiveFinite=(n,d=0)=>Number.isFinite(n)?n:d;
const perspectiveClamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const perspectiveKey=n=>n?.familyIdentity??(n?.role?n.id+'@'+(n.life??0):n?.id);
const perspectiveTalent=n=>Number.isInteger(n?.talentSeed)?n.talentSeed>>>0:0;
const perspectiveStringHash=str=>{let n=2166136261;for(const c of String(str??''))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
const perspectiveRoll=(s,n,salt)=>hash(s.seed??0,perspectiveTalent(n),perspectiveStringHash(perspectiveKey(n)),salt);
const perspectiveAlive=n=>!!(n?.hp>0&&!n.dead&&!n.offline&&!n.ghost&&!n.soulForm&&!n.rescue&&!n.child&&!n.runEnded);
const perspectiveLevel=n=>Math.max(1,n?.role?1+Math.floor(Math.max(0,perspectiveFinite(n.xp))/50):Math.max(civicRankLevel(n),1+Math.floor(Math.max(0,perspectiveFinite(n.xp))/50)));
const perspectiveStat=(n,k)=>Math.max(1,perspectiveFinite(n?.stats?.[k],1),n?.role?1:1+3*civicRankSpecial(n,k));
function perspectiveSanitize(raw){
 const unlocked=perspectiveAdvanced.filter(id=>Array.isArray(raw?.unlocked)&&raw.unlocked.includes(id));
 const selected=[...perspectiveDefaults,...unlocked].includes(raw?.selected)?raw.selected:null;
 return {version:1,unlocked,selected,bender:raw?.bender===true&&perspectiveAdvanced.every(id=>unlocked.includes(id))};
}
function perspectiveMemory(n){
 const row=n?.perspectiveMemory;
 if(row?.version!==1||row.body!==perspectiveKey(n)||row.talent!==perspectiveTalent(n)){
  return n?.perspectiveImported?.talent===perspectiveTalent(n)?perspectiveSanitize(n.perspectiveImported.progress):perspectiveSanitize(null);
 }
 return perspectiveSanitize(row);
}
function perspectiveWrite(n,progress){
 const cleaned=perspectiveSanitize(progress);
 delete n.perspectiveImported;
 n.perspectiveMemory={...cleaned,body:perspectiveKey(n),talent:perspectiveTalent(n)};
 return n.perspectiveMemory;
}
// Living copies can carry body-specific progression only as a validated,
// portable profile. A different soul/body never inherits a previous pupil.
export function portablePerspectiveProgress(n){
 const row=n?.role||n?.familyIdentity||n?.id?perspectiveMemory(n):perspectiveSanitize(n?.perspectiveProgress);
 return row.unlocked.length||row.bender||row.selected?row:null;
}
export function commitPerspectiveImport(n){
 if(!n?.perspectiveImported)return false;perspectiveWrite(n,perspectiveMemory(n));return true;
}
export function queuePerspectiveImport(n,row){
 if(!n||!row)return false;const progress=perspectiveSanitize(row);
 if(!progress.unlocked.length&&!progress.bender&&!progress.selected)return false;
 n.perspectiveImported={talent:perspectiveTalent(n),progress};return true;
}
export function installPerspectiveProgress(n,row){
 if(!n||!row)return false;
 const clean=perspectiveSanitize(row);
 if(!clean.unlocked.length&&!clean.bender&&!clean.selected)return false;
 perspectiveWrite(n,clean);return true;
}
function perspectiveMage(s,n){
 return s.buildings?.[n.job]?.type==='university'||n.unit?.kind==='magic'||n.civicVocation==='mage'||n.magicTeacher===true||Array.isArray(n.nomadMagic)&&n.nomadMagic.length>0;
}
// High civic ranks can produce ordinary tutors, but benders require actual
// arcane aptitude AND an independent, sub-percent deterministic talent roll.
export function nativePerspectiveProfile(s,n){
 if(!perspectiveAlive(n)||n.role||n.creature||!n.settled)return perspectiveSanitize(null);
 const level=perspectiveLevel(n),perception=perspectiveStat(n,'perception'),intelligence=perspectiveStat(n,'intelligence');
 if(level<7||Math.max(perception,intelligence)<4)return perspectiveSanitize(null);
 const rare=level>=9&&perspectiveMage(s,n)&&intelligence>=4&&perspectiveRoll(s,n,97122)<.003;
 if(rare)return perspectiveSanitize({unlocked:perspectiveAdvanced,bender:true});
 const aptitude=perspectiveRoll(s,n,97123);if(aptitude>.24)return perspectiveSanitize(null);
 const known=['top-down'];
 if(level>=8&&aptitude<.16)known.push('third-person');
 if(level>=9&&aptitude<.08)known.push('first-person');
 return perspectiveSanitize({unlocked:known});
}
function perspectiveProgress(s,n){
 const mem=perspectiveMemory(n),native=n&&!n.role?nativePerspectiveProfile(s,n):perspectiveSanitize(null);
 return perspectiveSanitize({unlocked:[...mem.unlocked,...native.unlocked],selected:mem.selected,bender:mem.bender||native.bender});
}
export function rememberNativePerspective(s,n){
 if(!n||n.role)return false;
 const p=perspectiveProgress(s,n);if(!p.bender&&!p.unlocked.length)return false;
 perspectiveWrite(n,p);return true;
}
// Only new, naturally generated adult university workers occasionally begin
// as veteran scholars. There is no worldwide seeding on view or a free player unlock.
export function seedPerspectiveResident(s,n){
 if(!n||n.role||!n.settled||n.child||n.creature||s.buildings?.[n.job]?.type!=='university'||perspectiveRoll(s,n,97124)>=.002)return false;
 n.civicRank={version:1,xp:765,level:10,baseHp:n.maxHp??100,special:{intelligence:2,perception:1}};
 perspectiveWrite(n,{unlocked:perspectiveAdvanced,bender:true});return true;
}
function perspectiveRequirements(s,n,row,self=false){
 if(!row)return false;
 const level=perspectiveLevel(n),perc=perspectiveStat(n,'perception'),intel=perspectiveStat(n,'intelligence'),progress=perspectiveProgress(s,n);
 if(row.tier===0)return true;
 if(level<row.level+(self?4:0)||perc<row.perception+(self?2:0)||intel<row.intelligence+(self?2:0))return false;
 if(row.kind==='magic'){
  if(!perspectiveAdvanced.every(id=>progress.unlocked.includes(id)))return false;
  if(self&&perspectiveRoll(s,n,97125)>=.003)return false;
 }
 return true;
}
function perspectiveKnows(s,n,id){
 const p=perspectiveProgress(s,n);
 return id==='perspective-bender'?p.bender:[...perspectiveDefaults,...p.unlocked].includes(id);
}
function perspectiveBender(s,n){
 if(!perspectiveProgress(s,n).bender)return {unlocked:false,rank:0,range:0,duration:0,mana:0};
 const level=perspectiveLevel(n),perc=perspectiveStat(n,'perception'),intel=perspectiveStat(n,'intelligence');
 const rank=n.role?(level>=40&&perc>=18&&intel>=26?3:level>=25&&perc>=12&&intel>=18?2:1):2;
 return {unlocked:true,rank,range:4+rank*1.5,duration:3+rank*2,mana:14+rank*5};
}
function perspectiveNotice(s,n,text){
 n.perspectiveNotice={serial:++s.serial,text,at:s.time};
}
function perspectiveLessonId(s){return 'perspective-'+(++s.serial);}
function perspectiveLessonSafe(s,n,teacher,api){
 return perspectiveAlive(n)&&api.ready(s,n)&&!api.danger(s,n)&&(!teacher||teacher===n||
  perspectiveAlive(teacher)&&api.teacherReady(s,teacher,n)&&api.reachable(s,n,teacher,2.2)&&!api.danger(s,teacher));
}
function perspectiveLessonTeacher(s,n,q,api){
 if(q.teacherId==='self')return n;
 const teacher=api.actor(s,q.teacherId);
 return teacher&&q.teacherLife===perspectiveKey(teacher)&&q.teacherTalent===perspectiveTalent(teacher)?teacher:null;
}
function perspectiveEndLesson(s,n,api,text,failed=false){
 const old=n.perspectiveLesson;
 if(old){const teacher=perspectiveLessonTeacher(s,n,old,api);if(teacher&&teacher!==n)api.releaseTeacher(s,teacher,n,old.id);}
 delete n.perspectiveLesson;
 if(failed)n.perspectiveLessonRetry=s.time+6*api.wallRate;
 if(text)perspectiveNotice(s,n,text);
}
function perspectivePattern(s,n,q,size){
 const out=[];
 for(let i=0;i<size;i++){
  let k=Math.floor(hash(s.seed??0,perspectiveTalent(n),q.serial+q.round*782+i*17,97126)*4);
  if(i&&PERSPECTIVE_SYMBOLS[k]===out[i-1])k=(k+1+Math.floor(hash(s.seed??0,q.serial,i,97127)*3))%4;
  out.push(PERSPECTIVE_SYMBOLS[k]);
 }
 return out;
}
function perspectiveStartRound(s,n,q,api){
 const spec=perspectiveFromId(q.perspective),count=5+spec.tier+(q.round-1)*2;
 q.pattern=perspectivePattern(s,n,q,count);q.step=0;q.misses=0;
 q.watchAt=s.time+.7*api.wallRate;q.cueSeconds=1.0*api.wallRate;
 q.readyAt=q.watchAt+q.cueSeconds*count+.3*api.wallRate;
 q.deadlineAt=q.readyAt+2.6*api.wallRate;q.nextInputAt=q.readyAt;
}
function perspectiveStartLesson(s,n,teacher,id,api){
 const spec=perspectiveFromId(id),self=!teacher||teacher===n;
 if(!spec||!spec.tier||perspectiveKnows(s,n,id))return perspectiveBad('Choose a perspective that you have not mastered.');
 if(n.perspectiveLesson)return perspectiveBad('Finish or cancel your current perspective lesson.');
 if(n.perspectiveLessonRetry>s.time)return perspectiveBad('Wait briefly before trying the lesson again.');
 if(!perspectiveRequirements(s,n,spec,self))return perspectiveBad(self?'You do not yet meet the self-training requirements.':'You do not meet the lesson level and SPECIAL requirements.');
 if(!perspectiveLessonSafe(s,n,teacher,api))return perspectiveBad('Stand safely beside a willing teacher to begin.');
 if(!self){
  if(!perspectiveKnows(s,teacher,id))return perspectiveBad('This instructor has not mastered that perspective.');
  if(!teacher.role)rememberNativePerspective(s,teacher);
 }
 const idValue=perspectiveLessonId(s),q={id:idValue,serial:s.serial,body:perspectiveKey(n),talent:perspectiveTalent(n),
  teacherId:self?'self':teacher.id,teacherLife:self?null:perspectiveKey(teacher),teacherTalent:self?0:perspectiveTalent(teacher),
  perspective:id,round:1,rounds:3,step:0,startedAt:s.time,x:n.x,y:n.y,inside:n.inside??null,floor:n.houseHeight??0,hurt:n.lastHurt??null};
 n.perspectiveLesson=q;perspectiveStartRound(s,n,q,api);api.stop(s,n);
 if(!self)api.holdTeacher(s,teacher,n,q.id);
 return perspectiveOk('Observe the directional sequence, then repeat it from memory.',{id:idValue});
}
function perspectiveLessonCheck(s,n,q,api){
 if(!q||q.body!==perspectiveKey(n)||q.talent!==perspectiveTalent(n))return false;
 const teacher=perspectiveLessonTeacher(s,n,q,api);
 return !!teacher&&perspectiveLessonSafe(s,n,teacher,api)&&Math.hypot(n.x-q.x,n.y-q.y)<.20&&(n.inside??null)===q.inside&&(n.houseHeight??0)===q.floor&&
  (n.lastHurt??null)===q.hurt&&(teacher===n||perspectiveKnows(s,teacher,q.perspective));
}
function perspectiveCompleteLesson(s,n,q,api){
 const progress=perspectiveProgress(s,n),spec=perspectiveFromId(q.perspective);
 if(spec.kind==='magic')progress.bender=true;
 else progress.unlocked.push(spec.id);
 perspectiveWrite(n,progress);
 perspectiveEndLesson(s,n,api,spec.name+' mastered for this character.');
 return perspectiveOk(spec.name+' permanently learned for this character.',{learned:spec.id});
}
function perspectiveAnswer(s,n,a,api){
 const q=n.perspectiveLesson;
 if(!q||a.id!==q.id)return perspectiveBad('This lesson is no longer active.');
 if(!perspectiveLessonCheck(s,n,q,api)){
  perspectiveEndLesson(s,n,api,'The perspective lesson was interrupted.',true);return perspectiveBad('The perspective lesson was interrupted.');
 }
 if(!PERSPECTIVE_SYMBOLS.includes(a.symbol))return perspectiveBad('Choose one of the four directions.');
 if(s.time+1e-6<q.readyAt)return perspectiveBad('Watch the sequence before repeating it.');
 if(s.time>q.deadlineAt+1e-6){perspectiveEndLesson(s,n,api,'You ran out of time. Try the lesson again.',true);return perspectiveBad('You ran out of time.');}
 if(s.time+1e-6<q.nextInputAt)return perspectiveBad('Wait for the previous input to register.');
 if(a.round!==undefined&&a.round!==q.round||a.step!==undefined&&a.step!==q.step)return perspectiveBad('That lesson input is stale.');
 if(q.pattern[q.step]!==a.symbol){
  perspectiveEndLesson(s,n,api,'The remembered sequence was incorrect. Try again.',true);return perspectiveBad('Incorrect direction. Try again.');
 }
 q.step++;
 if(q.step===q.pattern.length){
  if(q.round===q.rounds)return perspectiveCompleteLesson(s,n,q,api);
  q.round++;perspectiveStartRound(s,n,q,api);return perspectiveOk('Round complete. Observe the next sequence.');
 }
 q.nextInputAt=s.time+.09*api.wallRate;q.deadlineAt=s.time+Math.max(1.45,2.1-(q.round-1)*.18)*api.wallRate;
 return perspectiveOk('',{step:q.step});
}
function perspectiveTemp(s,n){
 const q=n?.perspectiveTemporary;
 return q&&q.body===perspectiveKey(n)&&q.talent===perspectiveTalent(n)&&q.until>s.time&&perspectiveFromId(q.perspective)?.kind==='view'?q:null;
}
function perspectiveApplyTemp(s,n,from,id,kind,duration,api){
 const q={body:perspectiveKey(n),talent:perspectiveTalent(n),perspective:id,kind,until:s.time+duration*api.wallRate,source:from.name??'Perspective Bender',sourceId:from.id};
 const previous=perspectiveTemp(s,n);
 if(previous&&previous.kind==='disorient'&&previous.until>=q.until&&kind==='disorient')return false;
 n.perspectiveTemporary=q;
 perspectiveNotice(s,n,kind==='disorient'?'Your perspective has been disoriented.':'A temporary perspective has been bestowed.');
 return true;
}
function perspectiveOffers(s,n){
 return (Array.isArray(n.perspectiveOffers)?n.perspectiveOffers:[]).filter(q=>q&&q.until>s.time&&q.to===perspectiveKey(n)&&q.talent===perspectiveTalent(n)&&perspectiveFromId(q.perspective)).slice(-6);
}
function perspectiveMakeOffer(s,from,to,id,kind,api,duration=0){
 const q={id:perspectiveLessonId(s),from:from.id,fromBody:perspectiveKey(from),fromTalent:perspectiveTalent(from),to:perspectiveKey(to),talent:perspectiveTalent(to),
  name:from.name??'Wayfarer',perspective:id,kind,duration,until:s.time+25*api.wallRate};
 to.perspectiveOffers=[...perspectiveOffers(s,to).filter(v=>v.from!==from.id||v.kind!==kind),q].slice(-6);
 perspectiveNotice(s,to,q.name+(kind==='training'?' offers to teach you.':' offers a temporary perspective.'));
 return perspectiveOk(kind==='training'?'Training invitation sent.':'Perspective offer sent.',{id:q.id});
}
function perspectiveAccept(s,n,a,api){
 const offers=perspectiveOffers(s,n),q=offers.find(v=>v.id===a.id);
 if(!q||typeof a.accepted!=='boolean')return perspectiveBad('This perspective offer is no longer available.');
 n.perspectiveOffers=offers.filter(v=>v!==q);
 if(!a.accepted)return perspectiveOk('Offer declined.');
 const from=api.actor(s,q.from);
 if(!from||q.fromBody!==perspectiveKey(from)||q.fromTalent!==perspectiveTalent(from)||!perspectiveAlive(from))return perspectiveBad('The original caster is no longer present.');
 if(q.kind==='training')return perspectiveStartLesson(s,n,from,q.perspective,api);
 const b=perspectiveBender(s,from);
 if(!b.unlocked||!perspectiveKnows(s,from,q.perspective)||!api.reachable(s,n,from,b.range)||api.hostile(s,n,from))return perspectiveBad('The offered magic is no longer available.');
 if(!perspectiveAlive(n))return perspectiveBad('This character cannot receive the offered magic.');
 perspectiveApplyTemp(s,n,from,q.perspective,'offer',Math.min(q.duration,b.duration+3),api);
 return perspectiveOk('Temporary perspective accepted.');
}
function perspectiveCast(s,n,a,api){
 const b=perspectiveBender(s,n),target=api.actor(s,a.target);
 if(!b.unlocked||!api.casterReady(s,n)||n.perspectiveCastAt>s.time)return perspectiveBad('Perspective Bender magic is unavailable or recovering.');
 if(!['disorient','offer'].includes(a.kind)||!perspectiveAlive(target)||target===n||!api.reachable(s,n,target,b.range))return perspectiveBad('Choose a living target within visible casting range.');
 if(a.kind==='disorient'&&!api.hostile(s,n,target)||a.kind==='offer'&&api.hostile(s,n,target))return perspectiveBad('Disorientation is for hostiles; a perspective offer requires a non-hostile recipient.');
 const possible=PERSPECTIVE_MODES.filter(r=>r.kind==='view'&&r.tier>0&&r.tier<=b.rank+1&&perspectiveKnows(s,n,r.id));
 if(!possible.length)return perspectiveBad('Learn a perspective appropriate to your casting strength.');
 let mode=a.perspective?possible.find(r=>r.id===a.perspective):possible.find(r=>r.id!==(perspectiveTemp(s,target)?.perspective??perspectiveProgress(s,target).selected))??possible[0];
 if(!mode)return perspectiveBad('That viewpoint exceeds your casting strength.');
 const cost=Math.max(1,api.manaCost(s,n,b.mana+(mode.tier-1)*3));
 if(!Number.isFinite(n.mana)||n.mana+1e-6<cost)return perspectiveBad('Not enough mana for this perspective spell.');
 if(a.kind==='offer'&&!target.role&&!api.npcConsent(s,target,n))return perspectiveBad('This person does not wish to receive the spell.');
 n.mana=Math.max(0,n.mana-cost);n.perspectiveCastAt=s.time+(7+b.rank)*api.wallRate;
 api.visual(s,n,target,mode.id,a.kind);
 if(a.kind==='offer'){
  if(target.role)return perspectiveMakeOffer(s,n,target,mode.id,'magic',api,b.duration+3);
  perspectiveApplyTemp(s,target,n,mode.id,'offer',b.duration+3,api);return perspectiveOk('Temporary perspective offered.');
 }
 if(api.ward(s,n,target)||api.resisted(s,n,target,b.rank))return perspectiveOk('Your opponent resisted the perspective spell.');
 if(perspectiveApplyTemp(s,target,n,mode.id,'disorient',b.duration,api))api.disorient(s,n,target,b.rank,b.duration);
 return perspectiveOk('Perspective distorted.');
}
export function perspectiveAction(s,n,a,api){
 if(!perspectiveAlive(n)||!a||typeof a.op!=='string')return perspectiveBad('Only the current living character can use perspective training.');
 if(a.op==='select'){
  const spec=perspectiveFromId(a.perspective);
  if(!spec||spec.kind!=='view'||!perspectiveKnows(s,n,spec.id))return perspectiveBad('Learn that perspective before selecting it.');
  const p=perspectiveProgress(s,n);p.selected=spec.id;perspectiveWrite(n,p);return perspectiveOk();
 }
 if(a.op==='cancel'){perspectiveEndLesson(s,n,api,'Training cancelled.');return perspectiveOk('Training cancelled.');}
 if(a.op==='repeat')return perspectiveAnswer(s,n,a,api);
 if(a.op==='begin'){
  const teacher=!a.teacherId||a.teacherId==='self'?n:api.actor(s,a.teacherId);
  if(!teacher||teacher!==n&&teacher.role)return perspectiveBad('Another player must explicitly offer to teach you.');
  return perspectiveStartLesson(s,n,teacher,a.perspective,api);
 }
 if(a.op==='offer'){
  const target=api.actor(s,a.target),spec=perspectiveFromId(a.perspective);
  if(!target?.role||target===n||!spec?.tier||!perspectiveKnows(s,n,spec.id)||perspectiveKnows(s,target,spec.id)||
     !perspectiveLessonSafe(s,target,n,api)||!perspectiveRequirements(s,target,spec))return perspectiveBad('Choose a nearby eligible player and a mastered lesson.');
  return perspectiveMakeOffer(s,n,target,spec.id,'training',api);
 }
 if(a.op==='accept')return perspectiveAccept(s,n,a,api);
 if(a.op==='cast')return perspectiveCast(s,n,a,api);
 return perspectiveBad('Choose a valid perspective action.');
}
export function perspectiveTick(s,n,api){
 if(!n)return;
 if(n.perspectiveImported)commitPerspectiveImport(n);
 if(n.perspectiveTeaching&&n.perspectiveTeaching.until<=s.time)delete n.perspectiveTeaching;
 const q=n.perspectiveLesson;
 if(q){
  const teacher=perspectiveLessonTeacher(s,n,q,api);
  if(!perspectiveLessonCheck(s,n,q,api)||s.time>q.deadlineAt+1e-6)perspectiveEndLesson(s,n,api,'Perspective training interrupted or timed out.',true);
  else if(teacher&&teacher!==n)api.holdTeacher(s,teacher,n,q.id);
 }
 if(n.perspectiveTemporary&&!perspectiveTemp(s,n))delete n.perspectiveTemporary;
 if(n.perspectiveOffers)n.perspectiveOffers=perspectiveOffers(s,n);
}
export function perspectiveNpcAttempt(s,n,targets,api){
 if(n.role||n.perspectiveCastAt>s.time||!n.perspectiveMemory?.bender&&!nativePerspectiveProfile(s,n).bender)return false;
 const b=perspectiveBender(s,n);if(!b.unlocked)return false;
 rememberNativePerspective(s,n);
 const target=targets.find(t=>perspectiveAlive(t)&&!perspectiveTemp(s,t)&&api.reachable(s,n,t,b.range));
 return !!target&&perspectiveCast(s,n,{kind:'disorient',target:target.id},api).ok;
}
const perspectiveViewCache=new WeakMap();
export function invalidatePerspectiveNearby(n){if(n)perspectiveViewCache.delete(n);}
function perspectiveNearbyView(s,n,api,b){
 const old=perspectiveViewCache.get(n),key=perspectiveKey(n);
 if(old&&old.s===s&&old.key===key&&old.rank===b.rank&&s.time>=old.at&&s.time-old.at<.16&&Math.hypot(n.x-old.x,n.y-old.y)<.4)return old.rows;
 const teachers=[],targets=[];
 for(const t of api.near(s,n,Math.max(2.2,b.range))){
  if(t===n||!perspectiveAlive(t))continue;
  if(b.unlocked&&api.reachable(s,n,t,b.range))targets.push({id:t.id,name:t.name??t.creature??'Character',hostile:api.hostile(s,n,t),npc:!t.role});
  if(!api.reachable(s,n,t,2.2)||!api.teacherReady(s,t,n))continue;
  const progress=perspectiveProgress(s,t),perspectives=[...progress.unlocked,...(progress.bender?['perspective-bender']:[])];
  if(perspectives.length)teachers.push({id:t.id,name:t.name??'Perspective mentor',perspectives,npc:!t.role,rank:perspectiveLevel(t)});
 }
 const rows={teachers:teachers.slice(0,12),targets:targets.slice(0,20)};
 perspectiveViewCache.set(n,{s,key,rank:b.rank,at:s.time,x:n.x,y:n.y,rows});return rows;
}
export function perspectiveView(s,n,api){
 if(!n)return null;
 const progress=perspectiveProgress(s,n),q=n.perspectiveLesson,bender=perspectiveBender(s,n),temporary=perspectiveTemp(s,n);
 const available=PERSPECTIVE_MODES.map(r=>({...r,eligible:perspectiveRequirements(s,n,r),selfEligible:perspectiveRequirements(s,n,r,true),unlocked:r.kind==='magic'?progress.bender:[...perspectiveDefaults,...progress.unlocked].includes(r.id)}));
 const watch=q&&s.time<q.readyAt,active=q&&q.body===perspectiveKey(n)&&q.talent===perspectiveTalent(n)?{id:q.id,teacherId:q.teacherId,perspective:q.perspective,step:q.step,total:q.pattern.length,round:q.round,rounds:q.rounds,phase:watch?'watch':'repeat',
  pattern:watch?[...q.pattern]:[],cueIndex:watch?perspectiveClamp(Math.floor((s.time-q.watchAt)/q.cueSeconds),-1,q.pattern.length):-1,readyAt:q.readyAt,deadlineAt:q.deadlineAt,now:s.time,misses:q.misses??0}:null;
 const rows=perspectiveAlive(n)?perspectiveNearbyView(s,n,api,bender):{teachers:[],targets:[]};
 return {unlocked:[...perspectiveDefaults,...progress.unlocked],selected:progress.selected,available,bender,active,...rows,
  offers:perspectiveOffers(s,n).map(v=>({id:v.id,from:v.from,name:v.name,perspective:v.perspective,kind:v.kind,until:v.until})),
  temporary:temporary?{perspective:temporary.perspective,kind:temporary.kind,until:temporary.until,source:temporary.source}:null,
  cooldown:Math.max(0,(n.perspectiveCastAt??0)-s.time)/api.wallRate,notice:n.perspectiveNotice??null,now:s.time};
}
