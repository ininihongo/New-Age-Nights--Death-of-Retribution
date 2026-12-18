import {TUTORIAL_RESPAWN} from './tutorial-lessons.mjs';
import {GEAR} from './rules.mjs';

// The tutorial is opt-in. Its marks are earned in play, never changed by
// clicking a box; references teach concepts that don't need a live attempt.
export const TUTORIAL_KEY='nan-first-day-checklist-v1';
export const FIRST_DAY=Object.freeze([
 {id:'move',title:'Move and get your bearings',steps:[
  ['walk','Move with WASD, drag the touch joystick, or use the controller’s left stick.'],
  ['zoom','Zoom with the mouse wheel, two fingers, or the controller’s shoulder buttons.'],
  ['meters','Watch the Food and Water meters in your character’s status panel.',false]
 ]},
 {id:'drink',title:'Find drinking water',steps:[
  ['water','Go to the bank of a river or look for a spring. Stand close and face the water.',false],
  ['draw','Click or tap the water to gather it. With a controller, aim at it and press the right trigger. Pause between draws.'],
  ['drink','Open Inventory → Supplies. Select Water and choose Drink. Keep a little for later.']
 ]},
 {id:'food',title:'Find something to eat',steps:[
  ['bush','Walk up to a fruiting bush and gather from it. Look for a second bush if the first has run out of fruit.'],
  ['pack','Keep fruit in your pockets or pack. You can eat it directly without turning it into a ration.'],
  ['eat','Select an edible item and choose Eat. Refill your Food and Water meters before either runs out.']
 ]},
 {id:'first-sack',title:'Make and equip your first sack',steps:[
  ['kit-start','Open Inventory with I or the Field Menu. Check On your body and Carry equipment. A fresh traveler usually has a lit belt torch and a quarterstaff on their back. Inhabitants keep the resident’s belongings, and Living Characters bring their own gear.'],
  ['weight-basics','With empty pockets, 15 weight units fit 3 logs, 6 stones, or 150 Fiber. What you already carry takes up some of that capacity.',false],
  ['stage-fiber','Gather 14 Fiber total from grass or other fiber plants. You can gather and weave in batches of 3, then gather the last 2 for the sack.',false],
  ['nearby-materials','Crafting uses ingredients from your inventory and nearby piles you’re allowed to take. A Workshop Table isn’t needed for cloth or packs.',false],
  ['pack-recipes','Open the character window with I or the Inventory button, then select Crafting → Packs &amp; cloth. Select each item icon to see what it needs and how to make it.'],
  ['weave-cloth','Choose Weave cloth four times (3 Fiber each). Keep the cloth in reach.'],
  ['sew-sack','Choose Craft sack (4 Woven Cloth and 2 Fiber).'],
  ['wear-sack','Open Inventory → Carry equipment. Choose Equip on hand for the Sack. It holds 60 weight units; choose Open to see what’s inside.'],
  ['pack-identity','A pack keeps its own contents even when set down. A second empty sack won’t contain the first sack’s items.',false]
 ]},
 {id:'optional-workbench',title:'Optional: Make a Workshop Table',optional:true,steps:[
  ['gather-wood','Click or tap trees for 3 Wood. If logs end up in your hands, choose Put down hand load in Carry equipment near your other supplies.'],
  ['craft-bench','Open the Crafting tab → Workstations → Workshop Table → Craft (3 Wood).'],
  ['make-bench','Choose Place on the Workshop Table in Inventory and click or tap clear, level ground.']
 ]},
 {id:'body-kit',title:'Wear gear and draw your weapon',steps:[
  ['wear-gear','In Inventory, check On your body and Carry equipment. A sack fits one hand, a bag fits a hand or the body, and a backpack fits a hand or the back. Choose the matching Equip button.',false],
  ['unpack-weapon','Free the hands you need: stow a hand sack or put a hand-held light on your belt. Under On your body, draw a weapon from its sling or loop, or select a weapon under Equipment and choose Equip. If you have no weapon, find or buy one first.'],
  ['hands-free','The quarterstaff is a two-handed polearm. A bow also uses both hands. You can still gather into your pockets or pack, but occupied hands can’t haul loose items. If both hands and your storage are full, gathered items fall to the ground.',false],
  ['stow-weapon','Use Stow on back or Stow on hip, whichever fits the weapon. You can draw straight from that slot even when your pockets are full.']
 ]},
 {id:'safety',title:'Stay out of trouble',steps:[
  ['sneak','If you see hostiles, give them space. Tap C, use Sneak on touch, or press D-pad Down to crouch.'],
  ['sprint','Save stamina for getting away. Hold Shift, toggle Sprint on touch, or press the left stick to sprint.']
 ]},
 {id:'town',title:'Spend the first night safely',steps:[
  ['leads','If you’re lost, open Quests → Travel leads. Follow a road toward a settlement while it’s still light.'],
  ['talk','Talk to a resident with E, a tap, or A/Cross. A staffed market or tavern may have supplies for sale.'],
  ['rest','Once you’re somewhere safe, eat and drink if needed. If there’s a public bed available, interact with it and choose Sleep until dawn.']
 ]},
 {id:'husbandry-basics',title:'Optional: Get a wild animal to trust you',optional:true,steps:[
  ['animal-offer','Put a stack of four suitable raw foods in a hand. Grain is a good first try for chickens. Approach a wild adult slowly, then crouch and stand still. Let it take its first bite on its own.'],
  ['animal-bites','Leave enough food in your hand for all four bites, two seconds apart. Running, attacking or casting nearby can scare it away and cost one bite of progress. Wait for it to settle before trying again.',false],
  ['animal-care','Leave feed and water in a safe place. Hold a two-handed Shepherd’s crook from a Workshop Table and say “let’s go” in Talk to lead your animals, or “stay here” to settle them.',false]
 ]},
 {id:'elemental-basics',title:'Optional: Cast your first cantrip',optional:true,steps:[
  ['ready-magic','Press X to switch to Magic mode. On touch, use the three-line menu → Spellbook → Ready elemental casting. Free both hands or equip a casting focus.'],
  ['add-cantrip','Aim at open ground. Hold Space / Attack, then press 1 for Earth (or tap Earth in the casting controls).'],
  ['cast-cantrip','Release Attack to cast. Try one element first. Casting with more elements slows your walk, and stronger combinations need enough mana.'],
  ['keep-light','For light instead of a spell, release Attack without adding an element. The light stays at that strength until you Block.',false]
 ]},
 ...TUTORIAL_RESPAWN
]);
const autoStep=(group,step)=>!group.reference&&step[2]!==false;
const stepIds=new Set(FIRST_DAY.flatMap(group=>group.steps.filter(step=>autoStep(group,step)).map(([id])=>id)));
const coreStepIds=[...new Set(FIRST_DAY.filter(group=>!group.optional).flatMap(group=>group.steps.filter(step=>autoStep(group,step)).map(([id])=>id)))];
const CHECK_SCHEMA=2;

export function restoreTutorial(raw){
 let value;
 try{value=JSON.parse(raw);}catch{}
 // Version 1 stored manual ticks; they are not evidence of gameplay.
 const checks=value?.schema===CHECK_SCHEMA&&Array.isArray(value.checks)?value.checks.filter(id=>stepIds.has(id)):[];
 return {enabled:value?.enabled===true,checks:new Set(checks)};
}

// Called only after a successful solo action or an acknowledged host action.
export function tutorialActionSteps(command,reply,{gathered,supplies,equippedGearId}={}){
 if(!reply?.ok)return [];
 const {action,mode,item,kind,slot,choice,banner}=command;
 const steps=[];
 if(action==='gather'||action==='drawWell'){
  if(gathered==='water'||mode==='scoop'||action==='drawWell')steps.push('draw');
  if(gathered==='fruit')steps.push('bush');
 }
 if(supplies){
  if(supplies.wood>=3)steps.push('gather-wood');
  if(supplies.cloth>=4&&action==='carryPack'&&mode==='weaveCloth')steps.push('weave-cloth');
 }
 if(action==='eat')steps.push(item==='water'?'drink':'eat');
 if(action==='eat'&&item!=='water')steps.push('pack');
 if(action==='furnitureCraft'&&item==='furn_bench')steps.push('craft-bench');
 if(action==='furniturePlace'&&item==='furn_bench')steps.push('make-bench');
 if(action==='carryPack'&&reply.pack?.kind==='sack'){
  if(mode==='craft'&&kind==='sack')steps.push('sew-sack');
  if(mode==='equip'&&slot==='hand')steps.push('wear-sack');
 }
 if((action==='backWeapon'&&mode==='draw')||(action==='equip'&&GEAR[item]?.slot==='weapon')||
    (action==='gearEquip'&&typeof equippedGearId==='string'&&equippedGearId===command.gear))steps.push('unpack-weapon');
 if(action==='backWeapon'&&mode==='stow')steps.push('stow-weapon');
 if(action==='sneak'&&command.enabled===true)steps.push('sneak');
 if(action==='dialogue'&&choice==='greet'&&!banner)steps.push('talk');
 if(action==='sleep')steps.push('rest');
 if(action==='elemental'&&command.op==='add')steps.push('add-cantrip');
 if(action==='elemental'&&command.op==='release'&&['spell','golem'].includes(reply.outcome))steps.push('cast-cantrip');
 return steps;
}

// Local and hosted views provide different private evidence for the same bite.
export function tutorialObservationSteps(p,{animals=[],lastCast=null}={}){
 if(!p?.id)return [];
 const owner=p.id+'@'+(p.life??0);
 const steps=[];
 if(animals.some(a=>!a.dead&&!a.owner&&(a.tameProgress>0||a.taming?.owner===owner&&a.taming.count>0)))steps.push('animal-offer');
 if(p.elementalMode===true)steps.push('ready-magic');
 if(['spell','golem'].includes(lastCast?.kind))steps.push('ready-magic','cast-cantrip');
 return steps;
}

// These pointers explain existing actions; they never perform them or grant permission.
export function advisorWalkthrough({steward=false,working=false}={}){
 return steward?[
  {title:'Get the basics working',say:'Start with a Storehouse for supplies and a Gatherer for food and water.',how:'Open Build, choose the structure and place it on clear ground in town. At the site, deliver the listed materials, clear any blockers, and add labor.',link:'build'},
  {title:'Give people homes and jobs',say:'Build some housing, then make sure someone is gathering and someone is hauling.',how:'Speak to a settled resident and choose “I have a job for you.” Assign them to a finished workplace. A Construction Hut with a Builder helps finish later projects.'},
  {title:'Check what the town needs',say:'Before expanding, see what is running short and whether your workers have room to store it.',how:'Ask me for a town report. Once you have a University and a working mage, ask the mage to research an upgrade.',link:'report'}
 ]:[
  {title:'Get your bearings',say:'Find the Storehouse and the places people work. Use the roads to move between them.',how:'Walk close to a person or building and press E / Interact. Look for what each place sells, stores, or makes.'},
  {title:'Pick up a shift',say:working?'You already have work. Let’s see what needs doing on your shift.':'Want to get to know the settlement? Try a shift at one of our workplaces.',how:'Ask me for work, then follow the green arrow during your shift. It can point to supplies, a task, or where to drop off your load.',link:working?'nextTask':'jobs'},
  {title:'Find a place to rest',say:'Ask about a residential plot if you want to stay here.',how:'I can show the designated area if you qualify. Bring the materials and finish the labor when you stake your starter shelter.',link:'home'}
 ];
}

// Optional dialogue from the civilian Settlement Advisor, not an appointment.
export function warAdvisorWalkthrough(){
 return [
  {title:'Why appoint a War Advisor?',say:'I look after the town. A War Advisor leads your military: they assemble regiments, relay orders, and guard you with their own regiment.',how:'The faction can have one War Advisor at a time. If you lose them in the field, shout commands directly to nearby troops until you appoint a replacement.'},
  {title:'Appoint a captain and call a muster',say:'Speak to one of your own eligible captains and choose “Appoint as War advisor.” Choose someone whose regiment you want by your side.',how:'Speak to your War Advisor and choose captains under “Send muster requests.” You can also send requests at the Post Office. Check replies and arrivals, then choose “Muster the troops” or say “Form up” once a regiment has arrived. Late arrivals can still join.'},
  {title:'Lead and command the regiments',say:'Once they are formed, say “March” to bring the regiments with you and “Hold” to stop them. Your War Advisor relays the orders.',how:'Speak to the War Advisor for “Command mode” or for the spoken orders. You can address captains by number, then issue an order after they answer. Say “Break war party” when you want the captains to take their regiments home.'}
 ];
}

export function tutorialMarkup(){
 return FIRST_DAY.map((group,i)=>'<details data-tutorial-category="'+group.id+'"'+(!i?' open':'')+
  '><summary><span>'+group.title+'</span><span class="tutorial-count" data-tutorial-count="'+group.id+'"></span></summary>'+
  '<ol>'+group.steps.map((step)=>{
   const [id,text]=step;
   return '<li>'+ (autoStep(group,step)?
    '<label><input type="checkbox" disabled data-tutorial-step="'+id+'"><span>'+text+'</span></label>':
    '<p class="tutorial-reference">'+text+'</p>')+'</li>';
  }).join('')+'</ol></details>').join('');
}
export function mountFirstDayTutorial(panel,toggle,{storage,onFocus=()=>{}}={}){
 const categories=panel.querySelector('[data-tutorial-list]');
 categories.innerHTML=tutorialMarkup();
 const inputById=new Map([...categories.querySelectorAll('[data-tutorial-step]')].map(input=>[input.dataset.tutorialStep,input]));
 const countById=new Map([...categories.querySelectorAll('[data-tutorial-count]')].map(count=>[count.dataset.tutorialCount,count]));
 const summary=panel.querySelector('[data-tutorial-summary]');
 const prefs=restoreTutorial(storage?.read());
 let playing=false;
 const persist=()=>{try{storage?.write(JSON.stringify({schema:CHECK_SCHEMA,enabled:prefs.enabled,checks:[...prefs.checks]}));}catch{}};
 const refresh=()=>{
  for(const [id,input] of inputById)input.checked=prefs.checks.has(id);
  for(const group of FIRST_DAY){
   const earned=group.steps.filter(step=>autoStep(group,step));
   const total=earned.filter(([id])=>prefs.checks.has(id)).length;
   countById.get(group.id).textContent=group.reference?'Read':total+'/'+earned.length;
  }
  const coreEarned=coreStepIds.filter(id=>prefs.checks.has(id)).length;
  summary.textContent=coreEarned===coreStepIds.length?'Checklist complete. Make the realm your own.':
   coreEarned+' of '+coreStepIds.length+' earned · updated as you play';
 };
 refresh();
 function sync(){
  panel.hidden=!playing||!prefs.enabled;
  toggle.textContent='First-day tutorial: '+(prefs.enabled?'On':'Off');
  toggle.setAttribute('aria-pressed',String(prefs.enabled));
 }
 function focused(){return !panel.hidden&&panel.contains(panel.ownerDocument.activeElement);}
 const needs=id=>playing&&prefs.enabled&&stepIds.has(id)&&!prefs.checks.has(id);
 toggle.addEventListener('click',()=>{
  if(playing)return; // No changes until the player returns to the lobby.
  prefs.enabled=!prefs.enabled;
  persist();sync();
 });
 sync();
 panel.addEventListener('focusin',event=>{if(!panel.contains(event.relatedTarget))onFocus();});
 return {focused,needs,mark(...steps){
  let changed=false;
  for(const id of steps)if(needs(id)){prefs.checks.add(id);changed=true;}
  if(changed){refresh();persist();}
  return changed;
 },focus(){
  if(panel.hidden)return false;
  const section=categories.querySelector('summary');
  if(!section)return false;
  section.focus({preventScroll:true});
  return true;
 },sync(active){playing=Boolean(active);sync();}};
}
