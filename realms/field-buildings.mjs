import {territoryCount,buildingClaimRadius} from './territory.mjs';
import {BUILD,HOUSING,JOBS,MILITARY,structureLabor,display} from './rules.mjs';
import {realmOption,realmCost} from './world.mjs';
import {usesConstruction,isLaborOnlyClaimFlag,realmBuildingMaterials,REALM_PLAY_RATE,wellWaterStatus} from './sim.mjs';
import {industryRecipes} from './industry.mjs';

const buildingPurpose=Object.freeze({
 flag:'Claims nearby neutral land for a settlement. Use the banner to manage roads, walls and military formations.',
 tent:'Basic shelter for one resident. A settlement with food and water can use vacant housing to attract visitors.',
 hovel:'A permanent dwelling with room for two residents. Upgrade an existing Tent on suitable ground.',
 house:'A two-story dwelling. Upgrade an existing Hovel on suitable ground.',
 home:'The largest residential upgrade, with three stories. Upgrade an existing House on suitable ground.',
 gatherer:'A Gatherer brings food and water to the settlement. Workers prefer available settlement wells when collecting water.',
 well:'A shallow well draws from nearby connected freshwater. Players and Gatherers share the same finite supply; rain or river flow can replenish it.',
 lumber:'A Forester cuts nearby trees and delivers timber. Stumps that remain in the ground can regrow.',
 mine:'A Miner extracts stone and ore for construction and metalwork.',
 store:'A Hauler collects supply piles and brings them here. The settlement draws on this stock for construction, trade and daily work.',
 armory:'Stores spare weapons, armor, ammunition and tools. Clerks bring eligible equipment from local stores. Recruits and workers draw only available town stock.',
 builder:'Assign Builders here. They can haul supplies from the storehouse to staked projects and work at the site.',
 market:'Buy and sell goods at a trading counter, or assign a Merchant and place a caravan order for another settlement.',
 bank:'Stores the settlement’s gold and funds caravan purchases. Bankers handle civic pay and collections.',
 school:'Children in this settlement attend lessons here in the morning, then return to their families. A Teacher can be assigned to the classroom.',
 tavern:'Serves food and drink when stocked. An Innkeeper brings provisions from storage, and traveling companies can lodge here.',
 smith:'Forge and repair equipment, order supplies for town workers and recruits, or process iron at the workshop.',
 barracks:'Enlist and equip melee recruits for this settlement.',
 range:'Enlist and equip ranged recruits for this settlement.',
 university:'Enlist mages and ask them to study building upgrades for this settlement.',
 posthouse:'Send letters through staffed Post Offices. Local workers deliver notes and carry responses back.',
 trapperYard:'Train Trappers using an available melee kit. They clear campsites, build fortifications and crew siege engines.',
 warTent:'Canvas quarters arranged around a field campfire.',
 warCommand:'The field command tent houses the campaign map and the battle plan table.',
 tower:'A defensive position for ranged and magic units. Its walls protect the defenders while they fire.',
 bloomery:'Turns wood into ash or charcoal and smelts ore into iron blooms for the Blacksmith.',
 joinery:'Saws wood into boards and makes barrels, wheels and tannin bark for other workshops.',
 tannery:'Steeps tannin bark, tans raw hides and cuts finished leather into straps.',
 loomhouse:'Spins fiber into yarn and weaves it into cloth or canvas.',
 dyehouse:'Makes dyestuff, dyes woven cloth and fulls cloth into a denser fabric.',
 pottery:'Fires clay into construction bricks or earthenware pots.',
 glassworks:'Melts sand into glass and shapes glass into bottles.',
 gristmill:'Grinds grain into flour or coarse meal for the Bakehouse.',
 bakehouse:'Mixes dough, bakes bread and cooks pottage for the settlement.',
 farmstead:'Uses grain and water to sow and harvest a larger batch of grain.'
});
const buildingQuantity=stock=>Object.entries(stock??{}).filter(([,n])=>Number.isFinite(n)&&n>0)
 .map(([k,n])=>n+' '+display(k)).join(', ')||'None';
const buildingDuration=seconds=>{
 if(seconds>0&&seconds<1)return '<1 s';
 const rounded=Math.ceil(seconds*10-1e-8)/10;
 return rounded+' s';
};
const buildingEstimate=(s,labor)=>buildingDuration(labor/Math.max(.1,realmOption(s,'workSpeed'))/REALM_PLAY_RATE);
const buildingWorkTime=(s,labor)=>buildingEstimate(s,labor)+' of active work with 1 builder';

/**
 * Describes a catalog entry, or a placed building/site when entity is given.
 * Values are plain text: callers own escaping and all presentation.
 */
export function describeRealmBuilding(world,key,entity=null){
 if(typeof key!=='string'||!Object.hasOwn(BUILD,key))return null;
 const def=BUILD[key],stats=[],s=world??{},title=def[0];
 const stage=Number.isFinite(entity?.labor)&&entity.labor>0;
 const tier=stage?entity?.levelTo??entity?.buildingTier:entity?.buildingLevel;
 if(tier===2||tier===3)stats.push(['Building level',String(tier)]);
 const laborOnly=isLaborOnlyClaimFlag(s,key);
 const timed=usesConstruction(s)||stage||laborOnly;
 if(stage){
  const required=entity.required??realmBuildingMaterials(s,key),delivered=entity.materials??{};
  const remaining=Object.fromEntries(Object.entries(required).map(([k,n])=>[k,n-(delivered[k]??0)]));
  const done=Number.isFinite(entity.work)?Math.max(0,Math.min(entity.labor,entity.work)):0;
  if(laborOnly)stats.push(['Required materials','None · labor only']);
  else stats.push(['Required materials',buildingQuantity(required)],['Delivered',buildingQuantity(delivered)],['Still needed on site',buildingQuantity(remaining)]);
  stats.push(['Progress',Math.floor(done/entity.labor*100)+'%']);
  if(entity.state)stats.push(['Status',String(entity.state)]);
  if(done<entity.labor)stats.push(['Active work remaining',buildingWorkTime(s,entity.labor-done)]);
 }else{
  stats.push(['Materials',laborOnly?'None · labor only':buildingQuantity(entity?.builtCost??realmBuildingMaterials(s,key))]);
  if(timed)stats.push(['Labor',structureLabor(key)+' worker-seconds'],
   ['Estimated build time',buildingWorkTime(s,structureLabor(key))]);
  else stats.push(['Build time','Immediate once the site and materials are approved']);
 }
 if(timed){
  const qualifier=s.retribution
   ?'Starts after site clearing and material delivery; time excludes travel, clearing and deliveries.'
   :'Excludes travel and waiting for labor. Working alongside a resident can finish it sooner.';
  stats.push(['Timing',laborOnly?'Starts once the ground is clear; time excludes travel and clearing.':stage&&entity.autonomous?'Excludes planning, travel and delivery; a crew on site can finish sooner.':qualifier]);
 }
 const people=entity?.id&&!stage?Object.values(s.people??{}).filter(n=>n.hp>0&&!n.dead):[];
 if(entity&&!stage&&Number.isFinite(entity.hp))stats.push(['Condition',entity.hp>0?Math.ceil(entity.hp)+' HP':'Ruined']);
 if(HOUSING.includes(key)){
  const previous=HOUSING[HOUSING.indexOf(key)-1],next=HOUSING[HOUSING.indexOf(key)+1];
  stats.push(['Resident capacity',String(def[3])]);
  if(previous&&!entity)stats.push(['Placement','Upgrade a '+display(previous)+' in place']);
  if(entity?.id&&!stage){
   stats.push(['Residents',people.filter(n=>n.home===entity.id).length+' / '+def[3]]);
   if(entity.reservedHome!=null)stats.push(['Reservation','Reserved for a player']);
   if(next){
    const waiting=Object.values(s.construction??{}).find(q=>q.target===entity.id);
    stats.push(['Next upgrade',display(next)]);
    if(waiting){
     const left=Math.max(0,waiting.labor-(waiting.work??0));
     stats.push(['Upgrade status',waiting.state??'Queued'],['Upgrade materials',buildingQuantity(waiting.required??realmCost(s,BUILD[next][1],'constructionCost'))]);
     if(Number.isFinite(left)&&left>0)stats.push(['Upgrade work remaining',buildingWorkTime(s,left)]);
    }else{
     stats.push(['Upgrade materials',buildingQuantity(realmCost(s,BUILD[next][1],'constructionCost'))]);
     if(timed)stats.push(['Upgrade estimate',buildingWorkTime(s,structureLabor(next))]);
    }
   }
  }
 }else if(Object.hasOwn(JOBS,key)){
  stats.push(['Job',JOBS[key]]);
  if(entity?.id&&!stage)stats.push(['Assigned workers',String(people.filter(n=>n.job===entity.id).length)]);
 }
 if(Object.hasOwn(MILITARY,key)){
  const {line}=MILITARY[key];
  stats.push(['Recruit class',line[0].toUpperCase()+line.slice(1)]);
  if(entity?.id&&!stage)stats.push(['Recruits',String(people.filter(n=>n.unit?.base===entity.id).length)]);
 }
 if(key==='flag'&&entity?.id&&!stage){
  stats.push(['Claimed hex tiles',String(territoryCount(s,entity.id))]);
  const original=Object.values(s.claims??{}).filter(id=>id===entity.id).length;
  if(original)stats.push(['Legacy regions retained',String(original)]);
 }
 if(!stage)stats.push(['Claim radius',buildingClaimRadius(entity??{type:key,radius:def[2]}).toFixed(1)+' world units']);
 if(key==='well'&&entity&&!stage){
  const intake=wellWaterStatus(s,entity);stats.push(['Current intake',intake?intake.units+' draws, 0.1 per draw':'Dry']);
 }
 if(key==='bank'&&entity&&!stage&&entity.stock)stats.push(['Gold in bank',String(entity.stock.gold??0)]);
 const recipes=industryRecipes(key);
 if(recipes.length){
  stats.push(['Workshop outputs',recipes.map(recipe=>recipe.name).join(', ')]);
  const seconds=recipes.map(recipe=>recipe.seconds);
  const min=Math.min(...seconds),max=Math.max(...seconds);
  stats.push(['Batch time',min===max?buildingDuration(max/REALM_PLAY_RATE):Math.round(min/REALM_PLAY_RATE)+'–'+Math.round(max/REALM_PLAY_RATE)+' s']);
 }
 return {title,description:buildingPurpose[key],stats};
}
