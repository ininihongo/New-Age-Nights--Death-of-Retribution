import {ELEMENTAL_LETTERS,ELEMENTAL_CANTRIPS,SINGLE_THRESHOLDS,COMPOSITE_THRESHOLDS,resolveElementalOutcome} from './elemental-catalog.mjs';
import {REALM_SPELLS} from './rules.mjs';

const say=(ok,message)=>({ok,message});
const supports={heal:{name:'Heal',mana:17},shield:{name:'Shield',mana:21}};
const legacySpell=id=>typeof id!=='string'?null:Object.hasOwn(REALM_SPELLS,id)?REALM_SPELLS[id]:Object.hasOwn(supports,id)?supports[id]:null;
const single=(letter,tier=1)=>'spell:'+letter+':'+tier;
const stable=(x)=>{let a=2166136261;for(const c of String(x))a=Math.imul(a^c.charCodeAt(0),16777619);return a>>>0;};
function lessonSpec(key){
 if(typeof key!=='string'||key.length>30)return null;
 const [kind,code,tier,extra]=key.split(':');
 if(extra!==undefined)return null;
 if(kind==='element'&&ELEMENTAL_LETTERS.includes(code)&&tier===undefined){
  const x=ELEMENTAL_CANTRIPS[code];
  return {key,kind,code,name:x.name+' ('+x.domain+') cantrip',time:0,duration:8};
 }
 if(kind==='legacy'&&tier===undefined&&legacySpell(code)){
  const x=legacySpell(code);
  return {key,kind,code,name:x.name,time:0,duration:x.kind==='channel'?28:12,focus:1,cost:x.mana};
 }
 if(kind!=='spell'||!/^[EAFW]{1,3}$/.test(code??'')||!/^[1-5]$/.test(tier??''))return null;
 const index=Number(tier)-1,time=(code.length===1?SINGLE_THRESHOLDS:COMPOSITE_THRESHOLDS)[index];
 const spell=resolveElementalOutcome([...code],time,{focus:'grimoire'});
 if(!spell?.name||!['spell','golem'].includes(spell.kind)||spell.tier!==index+1)return null;
 return {key,kind,code,tier:index+1,name:spell.name,time,duration:10+index*4+(code.length-1)*5,focus:code.length};
}
function instructionPlan(n){
 const trained=Array.isArray(n.elementalKnown)?n.elementalKnown.filter(l=>ELEMENTAL_LETTERS.includes(l)):ELEMENTAL_LETTERS;
 const provided=Array.isArray(n.magicLessonsKnown)?n.magicLessonsKnown.filter(k=>lessonSpec(k)):null;
 const known=Array.isArray(n.learnedSpells)?n.learnedSpells.map(k=>k==='ghostForm'?'possessBody':k):[];
 for(const k of Array.isArray(n.nomadMagic)?n.nomadMagic:[])if(typeof k==='string')known.push(k);
 const allowed=[...trained.map(l=>'element:'+l),...known.filter(k=>legacySpell(k)).map(k=>'legacy:'+k)];
 if(provided)return [...new Set([...allowed,...provided])].slice(0,192);
 if(n.unit?.kind==='magic'&&!n.nomadMagic?.length)allowed.push('legacy:ember','legacy:lance','legacy:heal','legacy:shield');
 const rank=Math.max(1,n.stats?.intelligence??1),bias=stable(n.id)%4;
 for(const [i,l] of trained.entries()){
  allowed.push(single(l,1));
  if(rank>=3||i===bias)allowed.push(single(l,2));
  if(rank>=6)allowed.push(single(l,3));
  if(rank>=10)allowed.push(single(l,4));
  if(rank>=14)allowed.push(single(l,5));
 }
 if(trained.length>1){
  const rotation=trained.slice(bias%trained.length).concat(trained.slice(0,bias%trained.length)),[a,b,c]=rotation;
  if(rank>=3)allowed.push('spell:'+a+b+':1','spell:'+b+a+':1');
  if(rank>=6)allowed.push('spell:'+a+b+':2','spell:'+a+c+':1');
  if(rank>=9)allowed.push('spell:'+a+a+b+':1','spell:'+b+a+b+':2');
  if(rank>=13)allowed.push('spell:'+a+a+b+':3','spell:'+b+a+b+':4');
  if(rank>=17)allowed.push('spell:'+a+a+b+':5');
 }
 return [...new Set(allowed)].filter(k=>lessonSpec(k));
}
function requiredFocus(l,capable){
 if(l.kind==='element')return null;
 if(l.kind==='legacy')return capable.magic?null:'Equip a wand, runed staff, or grimoire.';
 if(l.focus>=3||l.time>6&&l.focus>=2)return capable.book?null:'Bring a grimoire to channel this sequence.';
 if(l.focus===2&&capable.dual&&!capable.staff&&!capable.book)return 'Use one wand at a time for a composite.';
 if(l.focus===2&&!capable.magic)return 'Bring a wand, runed staff, or grimoire.';
 if(l.focus===2&&l.time>3&&!capable.staff&&!capable.book)return 'Bring a runed staff or grimoire for the longer channel.';
 if(l.focus===1&&l.time>0&&!capable.staff&&!capable.book&&!capable.hands)return 'Use free hands, a staff, or a grimoire to reach the required tier.';
 if(l.focus===1&&!capable.magic&&!capable.hands)return 'Free both hands or equip a casting focus.';
 return null;
}
const gradeKey=(p,api)=>api.life(p);
function state(p,api,create=false){
 const life=gradeKey(p,api);
 if(p.magicAcademy?.life===life)return p.magicAcademy;
 if(create)return p.magicAcademy={life,grades:{}};
 return null;
}
const dataFor=(s,p,api)=>state(p,api);
const fieldStages=['escort','field'];
function teacherFit(s,n,api){
 if(!n||!api.teacher(s,n))return false;
 return true;
}
function pupilGaps(s,p,l,api,checkEquipment=true){
 if(l.kind==='legacy'&&['possessBody','kickSoul','createHomunculus'].includes(l.code)&&!api.soul(s))return 'Soul magic is not available in this realm.';
 if(l.kind==='spell'){
  const missing=[...new Set(l.code)].filter(c=>!api.known(p).includes(c));
  if(missing.length)return 'First learn '+missing.map(c=>ELEMENTAL_CANTRIPS[c].name).join(', ')+'.';
 }
 return checkEquipment?requiredFocus(l,api.focus(p)):null;
}
function teacherGaps(s,n,l,api){
 if(l.kind==='legacy'&&['possessBody','kickSoul','createHomunculus'].includes(l.code)&&!api.soul(s))return 'Soul magic is not available in this realm.';
 if(l.kind==='spell'){
  const missing=[...new Set(l.code)].filter(c=>!api.known(n).includes(c));
  if(missing.length)return 'I still need to learn '+missing.map(c=>ELEMENTAL_CANTRIPS[c].name).join(', ')+' before teaching this.';
 }
 const gear=requiredFocus(l,api.focus(n));
 return gear?'I lack the right focus to demonstrate this. '+gear:null;
}
const status=s=>s==='scroll'?'Scroll in your inventory':s==='studied'?'Ready for a field test':s==='escort'?'Follow your teacher out of town':'Cast the assigned magic near your teacher';
function cleanLessonView(q,l,n){
 return {...l,id:q.id,stage:q.stage,stageLabel:status(q.stage),teacher:q.teacher,teacherName:n?.name??'your teacher',retries:q.retries??0,
  ...(q.site&&fieldStages.includes(q.stage)?{site:{x:q.site.x,y:q.site.y}}:null)};
}
export function magicAcademyCard(s,p,n,api){
 if(!teacherFit(s,n,api)||!api.speak(s,p,n))return null;
 const a=dataFor(s,p,api),q=a?.active,l=lessonSpec(q?.key),busy=n.magicField?.role!=null&&n.magicField.role!==p.role;
 const offers=instructionPlan(n).map(lessonSpec).filter(Boolean).map(l=>{
  const grade=a?.grades?.[l.key],until=(grade?.retryAt??0)-api.now(s);
  return {...l,grade:grade?.rate??null,wait:until>0?Math.ceil(until/api.day*24):0,requirement:teacherGaps(s,n,l,api)??pupilGaps(s,p,l,api)};
 }).sort((x,y)=>x.kind===y.kind?x.name.localeCompare(y.name):['element','spell','legacy'].indexOf(x.kind)-['element','spell','legacy'].indexOf(y.kind));
 return {offers,active:q?.teacher===n.id&&l?cleanLessonView(q,l,n):null,hasOtherLesson:!!q&&q.teacher!==n.id,busy};
}
export function magicAcademyStatus(s,p,api){
 const a=dataFor(s,p,api),q=a?.active,l=lessonSpec(q?.key),out=a?.last;
 if(!a)return null;
 return {active:q&&l?cleanLessonView(q,l,api.npc(s,q.teacher)):null,grades:a.grades,last:out??null};
}
function sayTeacher(n,ask,reply,status='agreed'){
 return {conversation:{speaker:n.name,ask,reply,status},...say(status!=='refused',reply)};
}
function releaseTeacher(s,p,q,api){
 const n=api.npc(s,q.teacher);
 if(n?.magicField?.role===p.role&&n.magicField.id===q.id){
  delete n.magicField;n.goal=null;
  if(q.start&&api.teacher(s,n)&&!api.inTown(s,n,n.flag))n.magicReturn={...q.start,until:s.time+85};
  api.unpause(n);
 }
 delete q.site;delete q.start;delete q.tourUntil;
}
export function magicAcademyAction(s,p,a,api){
 if(!api.pupil(s,p))return say(false,'Find a safe place before discussing or studying magic.');
 const row=state(p,api),q=row?.active,l=lessonSpec(q?.key);
 if(a.op==='discard'){
  if(!q||a.id!==q.id)return say(false,'That lesson is not in your inventory.');
  releaseTeacher(s,p,q,api);delete row.active;delete p.magicStudy;
  return say(true,'Lesson set aside.');
 }
 if(a.op==='study'){
  if(!q||a.id!==q.id||q.stage!=='scroll'||!l)return say(false,'That scroll is not available to study.');
  const n=api.npc(s,q.teacher);
  if(!teacherFit(s,n,api))return say(false,'Your original teacher is no longer available. Discard this scroll to start with another teacher.');
  api.stop(s,p);
  p.magicStudy={id:q.id,remaining:l.duration,x:p.x,y:p.y,inside:p.inside??null,floor:p.houseHeight??0,health:p.hp,hurt:p.lastHurt??null};
  return say(true,'Studying '+l.name+'. Stay still until the lesson finishes.');
 }
 const n=api.npc(s,a.teacher);
 if(!teacherFit(s,n,api)||!api.speak(s,p,n))return say(false,'Stand where you can speak to a Mage or University worker.');
 const plan=instructionPlan(n);
 if(a.op==='ask'){
  const l=lessonSpec(a.lesson),ask='Can you teach me '+(l?.name??'that magic')+'?';
  const no=reason=>sayTeacher(n,ask,reason,'refused');
  if(!l||!plan.includes(l.key))return no('I do not know that lesson well enough to teach it.');
  if(q)return no('Finish or set aside your current lesson first.');
  if(row?.grades?.[l.key]?.rate===100)return no('You have already passed this lesson.');
  if((row?.grades?.[l.key]?.retryAt??0)>api.now(s))return no('Wait until the 48 in-game hours have passed to try again.');
  const why=teacherGaps(s,n,l,api)??pupilGaps(s,p,l,api);
  if(why)return no(why);
  if(!api.room(s,p))return no('Make room in your inventory for a lesson scroll.');
  const save=state(p,api,true);
  const retake=save.grades[l.key]?.rate===50&&save.grades[l.key].teacher===n.id;
  save.active={id:'lesson-'+(++s.serial),key:l.key,teacher:n.id,stage:retake?'studied':'scroll',retries:0};
  delete save.last;
  if(retake)return sayTeacher(n,ask,'You already studied this lesson. When you are ready, we can head out for the retest.');
  return sayTeacher(n,ask,'Here is your lesson scroll. Use it from Inventory, stand still while studying, then come back to me.');
 }
 if(a.op!=='test'||!q||q.teacher!==n.id||q.id!==a.id||q.stage!=='studied'||!l)return say(false,'Finish studying and return to your original teacher.');
 const ask='I studied the scroll. Am I ready for the field test?',no=reason=>sayTeacher(n,ask,reason,'refused');
 if(!plan.includes(q.key))return no('I can no longer teach this lesson.');
 if((row.grades[q.key]?.retryAt??0)>api.now(s))return no('Wait until the 48 in-game hours have passed to try again.');
 const why=teacherGaps(s,n,l,api)??pupilGaps(s,p,l,api);
 if(why)return no(why);
 if((n.magicField&&n.magicField.id!==q.id)||!api.available(s,n))return no('I am still occupied. Ask me again when I am free.');
 const site=api.site(s,n,p);
 if(!site)return no('I cannot find safe clear ground beyond town. Ask later or try another teacher.');
 Object.assign(q,{site,start:api.returnPoint(s,n),stage:'escort',retries:0,tourUntil:s.time+120});
 delete row.last;delete n.magicReturn;
 n.magicField={role:p.role,id:q.id};
 api.unpause(n);
 return sayTeacher(n,ask,'Follow me out of town. I will tell you when it is time to show me.');
}
function paused(s,p,a,q,api,message){
 releaseTeacher(s,p,q,api);q.stage='studied';a.last={text:message,until:s.time+8};
}
export function magicStudyTick(s,p,seconds,active,api){
 const c=p.magicStudy;if(!c)return;
 const a=dataFor(s,p,api),q=a?.active,l=lessonSpec(q?.key);
 if(!q||c.id!==q.id||q.stage!=='scroll'||!l){delete p.magicStudy;return;}
 if(!active.includes(p.role)||!api.pupil(s,p)||p.x!==c.x||p.y!==c.y||(p.inside??null)!==c.inside||(p.houseHeight??0)!==c.floor||(p.lastHurt??null)!==c.hurt||p.hp<c.health){
  delete p.magicStudy;a.last={text:'Study interrupted. Use the scroll again when ready.',until:s.time+6};return;
 }
 c.remaining-=seconds;
 if(c.remaining>1e-7)return;
 delete p.magicStudy;q.stage='studied';
 a.last={text:'Lesson studied. Return to '+(api.npc(s,q.teacher)?.name??'your teacher')+' for the field test.',until:s.time+12};
}
function activeField(s,p,api){
 const a=dataFor(s,p,api),q=a?.active,n=q&&api.npc(s,q.teacher);
 if(q?.stage!=='field'||!teacherFit(s,n,api)||n.magicField?.id!==q.id||n.magicField.role!==p.role||!api.outside(s,p)||!api.outside(s,n)||
    api.distance(p,n)>5||api.distance(p,q.site)>6||!api.lineOfSight(s,n,p))return null;
 return {a,q,n};
}
export function magicTeacherTick(s,n,dt,api){
 const binding=n.magicField,back=n.magicReturn;
 if(!binding){
  if(!back)return false;
  if(!api.teacher(s,n)||!api.available(s,n)||api.danger(s,n)||s.time>=back.until||api.inTown(s,n,n.flag)){delete n.magicReturn;return false;}
  api.walk(s,n,back,dt);return true;
 }
 const p=api.player(s,binding.role),a=p&&dataFor(s,p,api),q=a?.active,l=lessonSpec(q?.key);
 if(!q||q.id!==binding.id||q.teacher!==n.id||!fieldStages.includes(q.stage)||!l||!q.site){delete n.magicField;return false;}
 if(!api.pupil(s,p,q.stage==='field')||!teacherFit(s,n,api)||!api.available(s,n)||!api.outside(s,q.site)||s.time>=q.tourUntil&&p.soulChannel?.kind!=='homunculus'){
  paused(s,p,a,q,api,'Field test paused. Speak to your teacher to resume.');return false;
 }
 if(api.danger(s,n)||api.danger(s,p)){
  paused(s,p,a,q,api,'Field test paused: it is not safe here. Speak to your teacher when it is clear.');return false;
 }
 if(q.stage==='escort'){
  if(api.distance(p,n)>7)return true;
  if(api.distance(n,q.site)>.55||!api.outside(s,n)){api.walk(s,n,q.site,dt);return true;}
  if(api.distance(p,n)<=4)api.face(n,p);
  if(api.distance(p,n)<=4&&api.outside(s,p)&&api.outside(s,n)&&api.lineOfSight(s,n,p)){
   q.stage='field';q.tourUntil=s.time+180;
   a.last={text:'Show me '+l.name+' now. You have three retries for interruptions.',until:s.time+14};
  }
 }else if(api.distance(p,n)>10||!api.outside(s,n)){
  paused(s,p,a,q,api,'You left the field test. Speak to your teacher to try again.');return false;
 }else api.face(n,p);
 return true;
}
export const magicExamActive=(s,p,api)=>!!activeField(s,p,api);
export function magicTrialElement(s,p,api){
 const trial=activeField(s,p,api),l=lessonSpec(trial?.q.key);
 return l?.kind==='element'?l.code:null;
}
export function magicTrialLegacy(s,p,key,api){
 return activeField(s,p,api)?.q.key==='legacy:'+key;
}
export function magicCastInterrupted(s,p,api){
 const trial=activeField(s,p,api);
 if(!trial)return;
 const {a,q}=trial;
 q.retries=(q.retries??0)+1;
 if(q.retries>3)return result(s,p,trial,api,false,'The fourth interruption ended the test.');
 const left=3-q.retries;
 a.last={text:'Channel interrupted. '+(left?left+' interruption retries still available.':'Next interruption ends the test.'),until:s.time+8};
}
function result(s,p,trial,api,pass,reason){
 const {a,q,n}=trial,l=lessonSpec(q.key);
 if(!l)return;
 a.grades[l.key]={rate:pass?100:50,teacher:n.id,...(pass?null:{retryAt:api.now(s)+2*api.day})};
 if(l.kind==='element')api.grantElement(p,l.code);
 if(l.kind==='legacy')api.grantLegacy(p,l.code);
 releaseTeacher(s,p,q,api);delete a.active;
 const text=(pass?'Passed: ':'Failed: ')+l.name+(pass?' now casts reliably (100%).':' now has a 50% cast success rate. Retake after 48 in-game hours.')+(reason?' '+reason:'');
 a.last={text,until:s.time+18};api.remember(s,p,text,n);
}
export function magicCastResult(s,p,cast,api){
 const trial=activeField(s,p,api);
 if(!trial)return;
 if(cast.interrupted)return magicCastInterrupted(s,p,api);
 const l=lessonSpec(trial.q.key);
 if(!l)return;
 const exact=l.kind==='element'?cast.recipe===l.code:l.kind==='spell'?cast.recipe===l.code&&cast.tier===l.tier:cast.legacy===l.code;
 result(s,p,trial,api,!!cast.ok&&exact,!cast.ok?'The spell failed.':!exact?'That was not the assigned spell.':'');
}
export function magicCastPermitted(s,p,{recipe,tier,legacy},api){
 const a=dataFor(s,p,api);
 if(!a)return true;
 const keys=legacy?['legacy:'+legacy]:[recipe?.length===1?'element:'+recipe:null,'spell:'+recipe+':'+tier];
 const trial=activeField(s,p,api),tested=trial?.q.key;
 if(keys.includes(tested)||a.grades?.[keys.at(-1)]?.rate===100)return true;
 const limited=keys.find(k=>k&&a.grades?.[k]?.rate===50);
 return !limited||api.roll(s,p,limited)<.5;
}
