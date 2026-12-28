import {STATS} from './rules.mjs';
import {proceduralLearned,proceduralMediumSkills} from './procedural-special.mjs';
import {subclassExecutable,subclassCastPlan} from './subclass-runtime.mjs';
import {subclassBoostDescription,subclassName} from './subclass-spellbook.mjs';

export const MAX_SKILL_HOTBARS=6, SKILL_HOTBAR_SLOTS=10;
const rows=[
 ['strength','endurance','Iron Bastion','Guard and protection','Take less attack damage for 6 seconds. Give up to four nearby companions a 14-point projectile ward.',40,16,5,'stone'],
 ['perception','intelligence','Astral Beacon','Tracking and control','Extend your exploration sight for 9 seconds and mark up to two visible hostiles within 7 tiles. Marked foes take more attack damage.',44,18,7,'survey'],
 ['endurance','agility','Unbroken Stride','Recovery and movement','Recover 28 stamina and gain a 30% movement bonus for 6 seconds.',38,10,0,'renew'],
 ['charisma','strength','Vanguard’s Call','Guard and protection','Inspire yourself and up to four companions within 6 tiles for 7 seconds: recover 15 stamina and deal 20% more attack damage.',50,23,6,'banner'],
 ['intelligence','charisma','Mercy Sigil','Healing and recovery','Restore up to 24 health to yourself and up to four nearby companions. Nearby downed allies can be stabilized.',55,30,4.5,'mercy'],
 ['agility','luck','Fortune Step','Recovery and movement','For 4 seconds you move 30% faster and take 55% less damage from ranged hits.',42,13,0,'evade'],
 ['luck','perception','Fortune’s Mark','Tracking and control','Curse the first visible foe in front of you within 6 tiles: deal 14 base damage, then slow it and mark it for 6 seconds.',46,21,6,'mark']
];
export const REINFORCED_SKILLS=Object.freeze(Object.fromEntries(rows.map(([stat,other,name,category,description,cooldown,cost,range,visual])=>{
 const id='reinforced-'+stat;
 return [id,Object.freeze({id,stat,other,name,category,description,cooldown,cost,range,visual})];
})));
export const HOTBAR_WEAPON_COOLDOWN='weaponHotbar';
export function hotbarWeapon(id){
 const match=typeof id==='string'&&/^weapon:(item|gear):([A-Za-z0-9._:-]{1,140})$/.exec(id);
 return match?{type:match[1],key:match[2]}:null;
}
const nativeSlot=()=>Array(SKILL_HOTBAR_SLOTS).fill(null);
const hotbarSkillId=id=>!!hotbarWeapon(id)||typeof id==='string'&&/^ps:(?:strength|perception|endurance|charisma|intelligence|agility|luck):[012]+$/.test(id)||typeof id==='string'&&/^subclass:cls-[a-z0-9-]{1,100}-[0-9]{2}$/.test(id)||typeof id==='string'&&/^(?:classic|reinforced)-(?:strength|perception|endurance|charisma|intelligence|agility|luck)$/.test(id)||
 typeof id==='string'&&/^(?:strength|perception|endurance|charisma|intelligence|agility|luck)-[0-9]{1,3}$/.test(id);
const hotbarIndex=(n,length)=>Number.isInteger(n)&&n>=0&&n<length;

// Serialize only the small, fixed-shape private loadout. The caller decides
// whether an ID merely has a valid format (load/save) or is actually learned.
export function skillHotbars(p,allowed=hotbarSkillId){
 const raw=p?.skillBars,source=Array.isArray(raw?.bars)?raw.bars.slice(0,MAX_SKILL_HOTBARS):[];
 const bars=Array.from(source,bar=>Array.from({length:SKILL_HOTBAR_SLOTS},(_,i)=>{
  const id=Array.isArray(bar)?bar[i]:null;
  return hotbarSkillId(id)&&allowed(id)?id:null;
 }));
 if(!bars.length){
  const first=nativeSlot();
  // Missing schema means the old fixed digit mappings are still in use.
  // Seed the first loadout once, without overwriting meaningful empty slots.
  for(const [i,stat] of Object.keys(STATS).entries()){
   const id='classic-'+stat;
   if(p?.stats?.[stat]>=4&&allowed(id))first[i]=id;
  }
  for(let i=0;i<3;i++){
   const id=p?.specialSlots?.[i];
   if(hotbarSkillId(id)&&p?.specialPicks?.includes?.(id)&&allowed(id))first[i+7]=id;
  }
  bars.push(first);
 }
 const closed=Array.isArray(raw?.closed)?[...new Set(raw.closed.slice(0,MAX_SKILL_HOTBARS).filter(b=>b>0&&hotbarIndex(b,bars.length)))].sort((a,b)=>a-b):[];
 const active=hotbarIndex(raw?.active,bars.length)&&!closed.includes(raw.active)?raw.active:0;
 return {active,bars,...(closed.length?{closed}:{})};
}

export function availableSkills(p,lookup,describe,gameTime=0){
 const learned=new Set(Array.isArray(p?.specialPicks)?p.specialPicks.filter(id=>typeof id==='string'&&!id.startsWith('ps:')):[]),skills=[];
 const add=(n,clockId=n.id)=>{
  const until=p?.cooldowns?.[clockId];
  skills.push({...n,remaining:Number.isFinite(until)?Math.max(0,until-gameTime):0});
 };
 for(const [stat,[label,name,description]] of Object.entries(STATS)){
  if(Number.isFinite(p?.stats?.[stat])&&p.stats[stat]>=4)
   add({id:'classic-'+stat,stat,name,description,cooldown:35,category:'Original SPECIAL moves',label},stat);
 }
 for(const id of learned){
  if(Object.hasOwn(REINFORCED_SKILLS,id)){add(REINFORCED_SKILLS[id]);continue;}
  if(!hotbarSkillId(id))continue;
  const n=lookup?.(id);
  if(!n?.cooldown||n.reinforced)continue;
  add({id,stat:n.stat,name:n.name,description:describe?.(p,n)??n.description,cooldown:n.cooldown,category:'SPECIAL signature moves'});
 }
 for(const n of proceduralMediumSkills(p))add({...n,category:(n.magic?'Elemental spellcraft · ':'Procedural mastery · ')+STATS[n.stat][0]},n.clockId);
 for(const a of proceduralLearned(p).filter(q=>q.kind==='skill')){
  const id='subclass:'+a.id,executable=subclassExecutable(a,a.letters),plan=executable?subclassCastPlan(p,a.id,a.letters,'skill'):null;
  add({id,stat:a.stat,name:a.name,category:'Subclass · '+subclassName(a.classId),description:subclassBoostDescription(a),
    letters:a.letters,unavailable:!executable,cooldown:plan?.cooldown??0},id);
 }
 return skills.sort((a,b)=>a.category.localeCompare(b.category)||a.name.localeCompare(b.name));
}

// Return either a private loadout update, a single allowed skill to execute,
// or an error. An invocation never takes an ability ID from its action body.
export function applySkillHotbar(p,a,allowed){
 const layout=skillHotbars(p);
 const fail=error=>({error});
 const bar=a.bar,slot=a.slot;
 switch(a.op){
 case 'add':
  if(layout.bars.length>=MAX_SKILL_HOTBARS)return fail('You can keep up to '+MAX_SKILL_HOTBARS+' skill hotbars.');
  layout.bars.push(nativeSlot());
  break;
 case 'remove': // Legacy direct action; the new HUD uses non-destructive close.
  if(!hotbarIndex(bar,layout.bars.length)||bar===0)return fail('The first hotbar stays on screen.');
  layout.bars.splice(bar,1);
  if(bar<layout.active)layout.active--;
  else if(bar===layout.active)layout.active=0;
  if(layout.closed){
   layout.closed=layout.closed.filter(i=>i!==bar).map(i=>i>bar?i-1:i);
   if(!layout.closed.length)delete layout.closed;
  }
  break;
 case 'close':
  if(!hotbarIndex(bar,layout.bars.length)||bar===0)return fail('The first hotbar stays on screen.');
  if(!layout.closed?.includes(bar))layout.closed=[...(layout.closed??[]),bar].sort((a,b)=>a-b);
  if(bar===layout.active)layout.active=0;
  break;
 case 'reopen':
  if(!layout.closed?.includes(bar))return fail('Choose one of your closed hotbars.');
  layout.closed=layout.closed.filter(n=>n!==bar);
  if(!layout.closed.length)delete layout.closed;
  break;
 case 'select':
  if(!hotbarIndex(bar,layout.bars.length)||layout.closed?.includes(bar))return fail('Choose one of your open skill hotbars.');
  layout.active=bar;
  break;
 case 'assign':
  if(!hotbarIndex(bar,layout.bars.length)||layout.closed?.includes(bar)||!hotbarIndex(slot,SKILL_HOTBAR_SLOTS))return fail('That hotbar slot does not exist.');
  if(a.id!==null&&(!hotbarSkillId(a.id)||!allowed(a.id)))return fail(hotbarWeapon(a.id)?'Keep that weapon in your equipment or carried inventory before assigning it.':'Learn that ability before assigning it.');
  layout.bars[bar][slot]=a.id;
  break;
 case 'use':{
  if(bar!==undefined&&bar!==layout.active)return fail('Select that hotbar before using it.');
  if(!hotbarIndex(slot,SKILL_HOTBAR_SLOTS))return fail('Choose a skill slot from 1 to 0.');
  const id=layout.bars[layout.active][slot];
  if(!id||!allowed(id))return fail(hotbarWeapon(id)?'That weapon is no longer in your carried inventory.':'No learned ability is assigned to this slot.');
  return {skill:id};
 }
 default:return fail('Choose a hotbar action.');
 }
 p.skillBars=layout;
 return {layout};
}
