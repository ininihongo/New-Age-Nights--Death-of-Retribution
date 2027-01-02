import {createVoxelTerrainState,voxelDensity,voxelSurfaceHeight,voxelMaterialAt,applyVoxelImpulse,awakenUnstableVoxels,stepVoxelTerrain,VOXEL_RESOLUTION} from './voxel-physics.mjs';
import {soilHealthAt,soilWaterlogged,validSoilRow} from './soil-moisture.mjs';
import {STUMP_MATERIAL,standingTimber,rootedTimber,woodyDebris,timberKind,continuousResourceRoot,woodlandSuccession} from './wildwood.mjs';
import {workedRoadAt,workedRoadLayer,validRoadLayers,WORKED_ROAD_PACE,WORKED_ROAD_INK} from './worked-road.mjs';
import {physicalPackId,physicalPackKind,cleanPhysicalPack,CARRY_PACK_COPY_LIMIT} from './carry-packs.mjs';
import {nextResourceDesign,resourceDesignFromRoll,validResourceDesign} from './resource-designs.mjs';
import {nearbyFortWalls,fortSegmentGap,FORT_WIDTH} from './fortifications.mjs';
import {fineWaterCoarseMass,fineWaterFrozenCoarseMass,reconcileFineWaterGrass,fineWaterCover,fineWaterCell,FINE_WATER_BUCKET} from './fine-water.mjs';
import {terrainHex,hexKey,hexCenter,hexCorners,hexCentersInRadius,hexesOverRect,neighbors,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';
import {GEOLOGY_VOXELS,BASIC_VOXELS,terrainVoxel,voxelProperties,voxelDepthKm} from './voxel-materials.mjs';
import {territoryAt,territoryRecordBounds,shiftedTerritoryRows} from './territory.mjs';
import {rollCharacterFoundations,foundationCapacity} from './character-foundations.mjs';
import {naturalTalentSeed,validNaturalTalent} from './special-tree.mjs';
import {COMMODITIES} from './rules.mjs';
import {furnitureItem} from './architecture.mjs';
import {itemBagUnits} from './item-mass.mjs';
import {realmStorageScale} from './building-levels.mjs';
import {INDUSTRY_RECIPES} from './industry.mjs';
import {createRoadAlignment,roadLinePoints,sameRoadLine,segmentGap,straightWaterCrossings} from './road-alignment.mjs';
import {weatherFrontForSlot} from './weather.mjs';
import {strataFractal,strataGeography,strataEnvironment,strataResourceMaps,strataWatershedBlock} from './strata-noise.mjs';
export const SIDE=16, DAY=180, CURRENT_REALM_GEN=12;
// Local definitions are also rendered by the controller. All updates are
// validated atomically by the simulation, never trusted from a guest.
const sandboxRule=(label,group,min,max,step,initial,description)=>Object.freeze({label,group,min,max,step,default:initial,description});
const scale=(label,group,description,min=0,max=4)=>sandboxRule(label,group,min,max,.1,1,description);
export const REALM_OPTIONS=Object.freeze({
 dayLengthMinutes:sandboxRule('Day length (minutes)','Time and environment',3,60,1,15,'Real minutes per in-game day. Changing this does not jump the time of day.'),
 seasonLengthDays:sandboxRule('Season length (days)','Time and environment',1,30,1,4,'In-game days per season. Changes keep your current season and its progress.'),
 weatherIntensity:scale('Weather intensity','Time and environment','Strength of rain, wind and snowfall. 0 switches off storms and precipitation without removing seasons.',0,2),
 seasonalGrowth:scale('Seasonal plant effects','Time and environment','How strongly seasons change berry harvests and plant regrowth. 0 keeps the same growth all year.',0,2),
 hazards:scale('Natural hazards','Time and environment','Frequency of natural earthquakes and subsidence. 0 disables new natural incidents.'),
 tideStrength:scale('Tide strength','Time and environment','Controls how far sea level rises and falls.'),
 voxelDynamics:sandboxRule('Material flow','Time and environment',0,1,1,1,'Let water flow and quake-stressed ground settle or fracture. 0 pauses material flow without undoing edits.'),
 rainfall:scale('Precipitation and recharge','Time and environment','How much ocean-fed rain and snow is deposited during wet weather.',0,3),
 fogRadius:sandboxRule('Base sight distance (tiles)','Travel and exploration',4,64,1,64,'Number of tiles a normal hero reveals while walking. Already surveyed map stays visible.'),
 playerSpeed:scale('Hero movement','Travel and exploration','Walking rate for keyboard controls and routes.',.3,3),
 npcSpeed:scale('NPC movement','Travel and exploration','Walking rate for residents, foes, workers and caravans.',.3,3),
 heroHealth:sandboxRule('Maximum hero health','Survival',25,400,5,100,'Upper bound on hero healing. Increasing this does not grant free healing.'),
 heroNeeds:sandboxRule('Food and water capacity','Survival',25,400,5,100,'Maximum food and water meters for heroes.'),
 hunger:scale('Hunger drain','Survival','How quickly heroes become hungry. 0 turns off hunger drain.'),
 thirst:scale('Thirst drain','Survival','How quickly heroes become thirsty. 0 turns off thirst drain.'),
 starvationDamage:scale('Deprivation damage','Survival','Health lost when a required food or water supply runs out.'),
 foodRestore:scale('Food restoration','Survival','How much of the food meter one ration fills.'),
 waterRestore:scale('Water restoration','Survival','How much of the thirst meter one drink fills.'),
 staminaRegen:scale('Stamina recovery','Survival','Stamina regenerated each second when not guarding.'),
 manaRegen:scale('Mana recovery','Survival','Mana regenerated each second.'),
 harvestYield:scale('Gathered and mined resources','Resources and building','Multiplies mineshaft output and legacy gathering. Individual field resources always yield one unit.',.1),
 resourceRegrow:scale('Resource regrowth rate','Resources and building','Faster values shorten the wait for nodes and planted trees.',.1),
 constructionCost:scale('Building material costs','Resources and building','Multiplies materials for new foundations, upgrades, and built road, bridge and wall sections. 0 makes those material costs free.'),
 foundationTilt:sandboxRule('Allowed foundation height difference','Resources and building',0,.6,.01,.15,'Highest minus lowest tile across building foundations, including newly sited town plots.'),
 workSpeed:scale('Worker task speed','Resources and building','Rate at which workers gather, mine, place roads and build campaign plots. Does not change walking.',.1),
 commissionSpeed:scale('Blacksmith commission speed','Resources and building','Rate at which supported blacksmith commissions are completed.',.1),
 gearCost:scale('Forge and ammo material costs','Resources and building','Multiplies materials for new forge commissions, self-forging and ammunition recipes.'),
 buyPrice:scale('Market buy price','Trade and rewards','Price you and your caravans pay. Paid goods cost at least one gold.',.1),
 sellPrice:scale('Market sell price','Trade and rewards','Price you and your caravans receive. Paid goods cost at least one gold.',.1),
 marketRestock:scale('Market replenishment','Trade and rewards','Stock replenished after each day when the trading post is used.'),
 lootYield:scale('Hostile loot','Trade and rewards','Loot from defeated hostiles. 0 turns off those drops.'),
 experience:scale('Experience gain','Trade and rewards','XP from combat, quests and other accomplishments.'),
 startingSupplies:scale('Starting supplies','Trade and rewards','Starter material counts for new heroes. Imported heroes and existing packs are unchanged.'),
 meleeDamage:scale('Melee damage','Combat','Damage caused by melee strikes.'),
 rangedDamage:scale('Ranged damage','Combat','Damage caused by physical projectiles.'),
 magicDamage:scale('Magic damage','Combat','Damage from hostile or friendly combat magic.'),
 attackRecovery:scale('Attack recovery length','Combat','Longer values extend the wait between attacks without slowing hit animations.',.5,3),
 healingPower:scale('Healing and ward power','Combat','Strength of healing spells, healing skills, and magic wards.'),
 ammoUse:sandboxRule('Ammo per shot','Combat',0,5,1,1,'Ammo spent by ammunition-using heroes and supply-dependent NPCs.'),
 ammoYield:sandboxRule('Ammo per craft','Combat',1,32,1,8,'Arrows or bolts produced by each crafting action.'),
 spellCost:scale('Mana cost','Combat','Mana spent when casting or attacking with magic.'),
 population:scale('New settlement population','Settlements and factions','Initial crowd size of newly populated NPC towns. Existing residents stay. At least one leader always spawns.',.1,2),
 visitorRate:scale('Visitor frequency','Settlements and factions','How often a player-founded town can attract new residents. 0 stops new arrivals.'),
 townGrowth:scale('Town growth rate','Settlements and factions','How often NPC towns look for an expansion project. 0 prevents new projects.'),
 worldEvents:scale('Campaign event frequency','Settlements and factions','Frequency of generic NPC fairs, surveys, and regional incidents.'),
 expeditions:scale('Scout expedition frequency','Settlements and factions','How often towns can schedule new scouting trips.'),
 diplomacy:scale('Treaty mission frequency','Settlements and factions','How often an eligible town may send a new treaty mission.'),
 warTension:scale('War tension growth','Settlements and factions','Rate that rival factions build tension toward war. 0 stops new autonomous declarations.'),
 raidFrequency:scale('Goblin and raid activity','Settlements and factions','Rate of natural raider activity, camp growth, and raid attempts. 0 prevents new autonomous raids.'),
});
export function realmOption(s,key){
 const v=s?.options?.[key];if(Number.isFinite(v))return v;
 if(key==='dayLengthMinutes'&&s?.calendar?.version!==1)return 3;
 return REALM_OPTIONS[key]?.default;
}
export function enableHigherConstructionCosts(s){
 if(!s||s.constructionCostVersion===1)return false;
 s.constructionCostVersion=1;return true;
}
export function realmCost(s,cost,key,legacy=false){
 const base=realmOption(s,key),scale=key==='constructionCost'&&!legacy&&s?.constructionCostVersion===1?base*3:base;
 if(!Number.isFinite(scale)||scale===1)return cost;
 return Object.fromEntries(Object.entries(cost).map(([k,n])=>[k,Math.round(n*scale)]).filter(([,n])=>n>0));
}
// The calendar advances independently from control-sensitive simulation seconds.
export const realmClockPace=s=>Number.isFinite(s.calendar?.anchor)&&s.calendar.version===1?(s.calendar.pace??5):1;
export const realmCalendarTime=s=>Number.isFinite(s.calendar?.anchor)&&s.calendar.version===1?
 (s.calendar.calendarAt??s.calendar.anchor)+(s.time-s.calendar.anchor)/realmClockPace(s):s.time;
// A realm shares one fixed north-temperate calendar and one sun. Neither
// the browser's timezone nor DST changes the monotonic simulation clock.
const WORLD_YEAR_DAYS=365,CLOCK_DAY_MINUTES=1440;
const MONTH_STARTS=[0,31,59,90,120,151,181,212,243,273,304,334,365];
const WORLD_MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const WORLD_WEEKDAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const SEASON_STARTS=[59,151,243,334,424];
const worldMod=(n,d)=>(n%d+d)%d;
const worldCalendarOn=s=>s?.worldCalendar?.version===1&&Number.isSafeInteger(s.worldCalendar.offset);
// Only civil/solar time is shifted by developer calendar edits. Deadlines and
// character age continue to use realmCalendarTime, even if the clock is set back.
export function realmSolarClock(s,calendarTime=realmCalendarTime(s)){
 const offset=s.worldCalendar?.devMinuteOffset;
 return offset>0&&offset<CLOCK_DAY_MINUTES&&Number.isInteger(offset)&&worldCalendarOn(s)?calendarTime+offset*DAY/CLOCK_DAY_MINUTES:calendarTime;
}
export function realmDayPhase(s,calendarTime=realmCalendarTime(s)){
 return worldMod(realmSolarClock(s,calendarTime),DAY);
}
function seasonalDay(absolute){
 const cycle=Math.floor((absolute-59)/WORLD_YEAR_DAYS),within=absolute-cycle*WORLD_YEAR_DAYS;
 let index=0;while(index<3&&within>=SEASON_STARTS[index+1])index++;
 const length=SEASON_STARTS[index+1]-SEASON_STARTS[index],step=within-SEASON_STARTS[index];
 return {phase:cycle*4+index+step/length,day:Math.floor(step)+1,length};
}
const legacyPhase=(day,anchor,length)=>(anchor?.phase??0)+(day-(anchor?.day??0))/length;
export function enableWorldCalendar(s,fresh=false,randomMorning=false){
 if(!s||worldCalendarOn(s)||!Number.isFinite(s.time))return false;
 if(fresh&&randomMorning){
  // Seed a civil minute, then convert to solar/standard time. Do not move
  // the simulation clock: weather, combat, and work deadlines are not civil.
  const spring=SEASON_STARTS[0],first=7*60,last=10*60;
  const civil=first+Math.floor((last-first+1)*hash(s.seed,spring,0,79117));
  const standard=civil-(summerTime(spring,civil)?60:0);
  s.calendar={version:1,anchor:s.time,calendarAt:standard*DAY/CLOCK_DAY_MINUTES,pace:realmClockPace(s)};
 }
 const clockDay=realmCalendarTime(s)/DAY,legacyLength=realmOption(s,'seasonLengthDays');
 const oldPhase=legacyPhase(clockDay,s.seasonAnchor,legacyLength),season=Math.floor(oldPhase),index=worldMod(season,4);
 const absolute=fresh?SEASON_STARTS[0]:Math.floor(season/4)*WORLD_YEAR_DAYS+SEASON_STARTS[index]+Math.floor((oldPhase-season)*(SEASON_STARTS[index+1]-SEASON_STARTS[index]));
 const lastLegacySlot=(Math.floor(Math.max(0,clockDay)*4/3)+1)*3;
 s.worldCalendar={version:1,offset:absolute-Math.floor(clockDay),ageDay:clockDay,ageYear:fresh?0:oldPhase/4,
  ...(!fresh?{legacyWeather:{until:lastLegacySlot,length:legacyLength,day:s.seasonAnchor?.day??0,phase:s.seasonAnchor?.phase??0}}:{})};
 return true;
}
export function realmCalendarYears(s){
 const day=realmCalendarTime(s)/DAY,w=s.worldCalendar;
 return worldCalendarOn(s)?w.ageYear+(day-w.ageDay)/WORLD_YEAR_DAYS:legacyPhase(day,s.seasonAnchor,realmOption(s,'seasonLengthDays'))/4;
}
function ordinalDate(absolute){
 const year=Math.floor(absolute/WORLD_YEAR_DAYS),yearDay=worldMod(absolute,WORLD_YEAR_DAYS);
 let month=0;while(month<11&&yearDay>=MONTH_STARTS[month+1])month++;
 return {year:year+1,month:month+1,monthName:WORLD_MONTHS[month],monthDay:yearDay-MONTH_STARTS[month]+1,yearDay:yearDay+1,
  weekday:WORLD_WEEKDAYS[worldMod(absolute,7)],week:Math.floor(absolute/7)+1};
}
const firstSunday=day=>day+worldMod(6-worldMod(day,7),7);
function summerTime(standardOrdinal,minute){
 const startOfYear=Math.floor(standardOrdinal/WORLD_YEAR_DAYS)*WORLD_YEAR_DAYS;
 const forward=firstSunday(startOfYear+MONTH_STARTS[2])+7,back=firstSunday(startOfYear+MONTH_STARTS[10]);
 // At 02:00 standard time in March, show 03:00; at 02:00 summer
 // time in November (01:00 on the standard clock), show 01:00 again.
 return (standardOrdinal>forward||standardOrdinal===forward&&minute>=120)&&
  (standardOrdinal<back||standardOrdinal===back&&minute<60);
}
const solarDays=Array(WORLD_YEAR_DAYS);
const radians=Math.PI/180,worldLatitude=45*radians;
function sunForOrdinal(absolute){
 const ordinal=worldMod(absolute,WORLD_YEAR_DAYS);
 if(solarDays[ordinal])return solarDays[ordinal];
 // The global sun follows a 45° N declination curve; the upper limb and
 // refraction are reflected in the sunrise altitude; civil twilight is -6°.
 // An equation-of-time approximation shifts solar noon naturally.
 const orbit=2*Math.PI/365*(ordinal-80);
 const decl=23.44*radians*Math.sin(orbit);
 const noon=CLOCK_DAY_MINUTES/2-(9.87*Math.sin(2*orbit)-7.53*Math.cos(orbit)-1.5*Math.sin(orbit));
 const arc=alt=>720/Math.PI*Math.acos(Math.max(-1,Math.min(1,(Math.sin(alt*radians)-Math.sin(worldLatitude)*Math.sin(decl))/(Math.cos(worldLatitude)*Math.cos(decl)))));
 const horizon=arc(-.833),twilight=arc(-6),scale=DAY/CLOCK_DAY_MINUTES;
 return solarDays[ordinal]=Object.freeze({sunrise:(noon-horizon)*scale,sunset:(noon+horizon)*scale,dawn:(noon-twilight)*scale,dusk:(noon+twilight)*scale});
}
const legacySun=Object.freeze({sunrise:10,sunset:140,dawn:0,dusk:152});
export function realmSunHours(s,calendarTime=realmCalendarTime(s)){
 return worldCalendarOn(s)?sunForOrdinal(Math.floor(realmSolarClock(s,calendarTime)/DAY)+s.worldCalendar.offset):legacySun;
}
export function realmSunIsUp(s,calendarTime=realmCalendarTime(s)){
 const day=realmSunHours(s,calendarTime),phase=realmDayPhase(s,calendarTime);
 return phase>=day.sunrise&&phase<day.sunset;
}
export function nextRealmSunrise(s,calendarTime=realmCalendarTime(s)){
 const solar=realmSolarClock(s,calendarTime),shift=solar-calendarTime;
 const start=Math.floor(solar/DAY)*DAY-shift;
 const today=start+(worldCalendarOn(s)?realmSunHours(s,calendarTime).sunrise:17);
 if(today>calendarTime+.04)return today;
 return start+DAY+(worldCalendarOn(s)?realmSunHours(s,start+DAY+.000001).sunrise:17);
}
export function realmCalendarDate(s,calendarTime=realmCalendarTime(s)){
 const standard=Math.floor(realmSolarClock(s,calendarTime)/DAY*CLOCK_DAY_MINUTES+1e-7),day=Math.floor(standard/CLOCK_DAY_MINUTES);
 const shifted=worldCalendarOn(s),ordinal=day+(shifted?s.worldCalendar.offset:0),standardMinute=worldMod(standard,CLOCK_DAY_MINUTES);
 const dst=shifted&&summerTime(ordinal,standardMinute),civil=standardMinute+(dst?60:0);
 const civilOrdinal=ordinal+Math.floor(civil/CLOCK_DAY_MINUTES);
 const date=ordinalDate(civilOrdinal),minute=worldMod(civil,CLOCK_DAY_MINUTES);
 const sun=shifted?sunForOrdinal(civilOrdinal):legacySun;
 const localTime=value=>{
  const standard=value/DAY*CLOCK_DAY_MINUTES;
  return Math.round(standard)+(shifted&&summerTime(civilOrdinal,standard)?60:0);
 };
 return {...date,hour:Math.floor(minute/60),minute:minute%60,dst,sunrise:localTime(sun.sunrise),sunset:localTime(sun.sunset),isDay:realmSunIsUp(s,calendarTime)};
}
export function realmNightShade(s,time=s.time){
 const clock=realmCalendarTime(s)+(time-s.time)/realmClockPace(s),q=realmDayPhase(s,clock);
 const smooth=x=>{
  const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);
 };
 if(!worldCalendarOn(s))return Math.max(smooth((q-131)/21),1-smooth(q/21));
 const {dawn,sunrise,sunset,dusk}=realmSunHours(s,clock);
 return Math.max(1-smooth((q-dawn)/(sunrise-dawn)),smooth((q-sunset)/(dusk-sunset)));
}
export const realmDayLength=s=>DAY*realmClockPace(s);

const DEV_WORLD_KEYS=new Set(['year','month','day','hour','rate','season','weatherIntensity','rainfall']);
const DEV_WORLD_SEASON_MONTH=Object.freeze({Spring:3,Summer:6,Fall:9,Winter:12});
export function devWorldState(s){
 const d=realmCalendarDate(s),c=realmClimate(s);
 return {year:d.year,month:d.month,day:d.monthDay,hour:d.hour+d.minute/60,minute:d.minute,season:c.season,
  rate:5/realmClockPace(s),weather:c.weather,weatherIntensity:realmOption(s,'weatherIntensity'),rainfall:realmOption(s,'rainfall')};
}
export function applyDevWorld(s,fields){
 const fail=message=>({ok:false,message});
 if(!Number.isFinite(s?.time)||!fields||typeof fields!=='object'||Array.isArray(fields))return fail('Choose valid world settings.');
 const keys=Object.keys(fields),has=key=>Object.hasOwn(fields,key);
 if(!keys.length||keys.some(key=>!DEV_WORLD_KEYS.has(key)))return fail('Choose at least one supported world setting.');
 const nextOptions={...s.options};
 for(const key of ['weatherIntensity','rainfall']){
  if(!has(key))continue;
  const v=fields[key],def=REALM_OPTIONS[key],steps=Number.isFinite(v)?(v-def.min)/def.step:NaN;
  if(!Number.isFinite(v)||v<def.min||v>def.max||Math.abs(steps-Math.round(steps))>1e-7)return fail(def.label+' must be '+def.min+' to '+def.max+' in steps of '+def.step+'.');
  const normalized=Number((def.min+Math.round(steps)*def.step).toFixed(6));
  if(normalized===def.default)delete nextOptions[key];else nextOptions[key]=normalized;
 }
 let nextCalendar, nextWorld;
 const elapsed=realmCalendarTime(s);
 if(has('rate')){
  const rate=fields.rate;
  if(!Number.isFinite(rate)||rate<.25||rate>5)return fail('Clock rate must be between 0.25x and 5x.');
  nextCalendar={...s.calendar,version:1,anchor:s.time,calendarAt:elapsed,pace:5/rate};
  if(rate===1)delete nextOptions.dayLengthMinutes;else nextOptions.dayLengthMinutes=15/rate;
 }
 if(keys.some(key=>['year','month','day','hour','season'].includes(key))){
  const current=realmCalendarDate(s);
  if(has('season')&&(typeof fields.season!=='string'||!Object.hasOwn(DEV_WORLD_SEASON_MONTH,fields.season)))return fail('Choose Spring, Summer, Fall or Winter.');
  const year=has('year')?fields.year:current.year;
  const month=has('month')?fields.month:has('season')?DEV_WORLD_SEASON_MONTH[fields.season]:current.month;
  const day=has('day')?fields.day:has('season')?1:current.monthDay;
  const hour=has('hour')?fields.hour:current.hour+current.minute/60;
  if(!Number.isInteger(year)||year<1||year>9999||!Number.isInteger(month)||month<1||month>12||
    !Number.isInteger(day)||day<1||day>MONTH_STARTS[month]-MONTH_STARTS[month-1])return fail('Choose a valid date in year 1 through 9999.');
  const minute=Number.isFinite(hour)?Math.round(hour*60):NaN;
  if(!Number.isFinite(hour)||minute<0||minute>=CLOCK_DAY_MINUTES||Math.abs(hour*60-minute)>1e-7)return fail('Choose a time from 00:00 to 23:59.');
  const ordinal=(year-1)*WORLD_YEAR_DAYS+MONTH_STARTS[month-1]+day-1;
  if(has('season')&&ASHEN_SEASONS[worldMod(Math.floor(seasonalDay(ordinal).phase),4)]!==fields.season)
   return fail('That date does not match the selected season.');
  const civil=ordinal*CLOCK_DAY_MINUTES+minute;
  // Match the game's normal daylight-saving display, including 00:00 dates
  // whose standard time is 23:00 on the prior day and repeated fall hours.
  const candidate=[civil,civil-60].find(v=>{
   const d=Math.floor(v/CLOCK_DAY_MINUTES);
   return v+(summerTime(d,worldMod(v,CLOCK_DAY_MINUTES))?60:0)===civil;
  });
  if(candidate===undefined)return fail('That hour is skipped by daylight saving time.');
  const currentStandard=Math.floor(elapsed/DAY*CLOCK_DAY_MINUTES+1e-7);
  const targetStandard=worldMod(candidate,CLOCK_DAY_MINUTES);
  const devMinuteOffset=worldMod(targetStandard-currentStandard,CLOCK_DAY_MINUTES);
  const worldOffset=Math.floor(candidate/CLOCK_DAY_MINUTES)-Math.floor((currentStandard+devMinuteOffset)/CLOCK_DAY_MINUTES);
  // Preserve saved age anchors. Create them for old saves without otherwise
  // migrating/mutating the realm until all submitted fields are valid.
  nextWorld={...s.worldCalendar,version:1,offset:worldOffset,devMinuteOffset,
   ageDay:worldCalendarOn(s)?s.worldCalendar.ageDay:elapsed/DAY,
   ageYear:worldCalendarOn(s)?s.worldCalendar.ageYear:realmCalendarYears(s)};
  delete nextWorld.legacyWeather;
 }
 if(nextCalendar)s.calendar=nextCalendar;
 if(nextWorld)s.worldCalendar=nextWorld;
 if(has('rate')||has('weatherIntensity')||has('rainfall'))s.options=nextOptions;
 return {ok:true,message:'World settings applied.'};
}

export function retimeRealmCalendar(s,pace){
 const old=realmClockPace(s),at=s.time,d=s.director,legacy=s.calendar?.version!==1,ratio=pace/old;
 if(!Number.isFinite(at)||!Number.isFinite(pace)||pace<1)return false;
 if(!legacy&&old===pace)return false;
 s.calendar={version:1,anchor:at,calendarAt:realmCalendarTime(s),pace};
 const future=(obj,key,scale=ratio)=>{
  if(Number.isFinite(obj?.[key])&&obj[key]>at)obj[key]=at+(obj[key]-at)*scale;
 };
 for(const n of Object.values(s.people??{}))future(n,'mealUntil');
 for(const q of Object.values(s.known??{}))if(Number.isFinite(q.last))q.last=at+(q.last-at)*ratio;
 if(d){
  future(d,'geoAt');
  if(legacy){
   for(const key of ['nextEvent','nextLetter','nextStrategy','nextCampSeed'])future(d,key,2);
  }
  for(const w of Object.values(d.wars??{}))future(w,'after');
  for(const a of Object.values(d.alliances??{}))future(a,'until');
  for(const t of Object.values(d.towns??{})){
   for(const key of ['giftAgain','nextTreaty','nextExpedition'])future(t,key);
   if(legacy)for(const key of ['nextGrowth','raidAt','nextRecruit','nextOutpost'])future(t,key,2);
  }
 }
 return true;
}
export function setRealmOptions(s,input){
 const fail=message=>({ok:false,message});
 if(!s||!Number.isFinite(s.time)||input!==null&&(typeof input!=='object'||!input||Array.isArray(input)))return fail('Choose a valid options form.');
 const options=input===null?{}:{...s.options};
 for(const [key,value] of Object.entries(input??{})){
  const def=Object.hasOwn(REALM_OPTIONS,key)?REALM_OPTIONS[key]:null;
  if(!def||!Number.isFinite(value)||value<def.min-1e-9||value>def.max+1e-9)return fail('Out-of-range or unknown setting: '+key+'.');
  const steps=(value-def.min)/def.step;
  if(Math.abs(steps-Math.round(steps))>1e-7)return fail('Choose a valid step for '+def.label+'.');
  const normalized=Number((def.min+Math.round(steps)*def.step).toFixed(6));
  if(normalized===def.default)delete options[key];else options[key]=normalized;
 }
 const previousSeasonDays=realmOption(s,'seasonLengthDays'),newSeasonDays=options.seasonLengthDays??REALM_OPTIONS.seasonLengthDays.default;
 if(!worldCalendarOn(s)&&previousSeasonDays!==newSeasonDays){
  const day=realmCalendarTime(s)/DAY;
  s.seasonAnchor={day,phase:climatePhase(s,day)};
 }
 if(input===null||Object.hasOwn(input,'dayLengthMinutes'))retimeRealmCalendar(s,(options.dayLengthMinutes??15)/3);
 s.options=options;
 for(const p of Object.values(s.players??{})){
  p.hp=Math.min(p.hp,realmOption(s,'heroHealth'));
  const max=realmOption(s,'heroNeeds');p.food=Math.min(p.food,max);p.water=Math.min(p.water,max);
 }
 return {ok:true,message:input===null?'Game options reset.':'Game options saved.'};
}

export const cellKey=(x,y)=>x+','+y, chunkAt=(x,y)=>[Math.floor(x/SIDE),Math.floor(y/SIDE)];
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function hash(seed,x,y,k=0){
 let h=(seed^Math.imul(x,0x9e3779b1)^Math.imul(y,0x85ebca77)^Math.imul(k,0xc2b2ae3d))>>>0;
 h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);
 return ((h^(h>>>16))>>>0)/4294967296;
}
export const ASHEN_SEASONS=Object.freeze(['Spring','Summer','Fall','Winter']);
const skyTypes={
 clear:['Clear',0,0,0,.07,0,0,1],overcast:['Overcast',.54,0,0,.10,0,0,0],breeze:['Windy',.22,0,0,.48,0,0,0],
 fog:['Fog',.30,0,0,.08,.54,0,-2],drizzle:['Drizzle',.54,.22,0,.13,.12,0,-1],rain:['Rain',.67,.62,0,.28,.15,0,-3],
 heavy:['Heavy rain',.83,.95,0,.44,.22,0,-4],thunder:['Thunderstorm',.95,1.18,0,.72,.20,.8,-4],
 hail:['Hail',.80,.40,.23,.57,.17,.14,-3],heatwave:['Heat wave',.10,0,0,.08,.02,0,8],
 sleet:['Sleet',.68,.34,.38,.42,.17,0,-1],snow:['Snow',.62,0,.63,.22,.17,0,-2],
 blizzard:['Blizzard',.91,0,1.25,.89,.65,0,-6],frost:['Frost',.12,0,0,.06,.09,0,-5],
 icefog:['Freezing fog',.47,0,0,.07,.68,0,-6],
};
const cycleMod=(n,r)=>(n%r+r)%r;
const climateClamp=x=>Math.max(0,Math.min(1,x));
const climateMix=(a,b,x)=>a+(b-a)*x;
const climateEase=x=>{const v=climateClamp(x);return v*v*(3-2*v);};
function climatePhase(s,day){
 if(worldCalendarOn(s))return seasonalDay(day+s.worldCalendar.offset).phase;
 return legacyPhase(day,s.seasonAnchor,realmOption(s,'seasonLengthDays'));
}
const climateSlot=day=>Math.max(0,Math.floor(day*4));
const climateHistory=new WeakMap();
const frozenShare=t=>1-climateEase(t/3);
const skyWater=k=>skyTypes[k][2]+skyTypes[k][3];
function seasonalThermal(phase){
 const season=Math.floor(phase),i=cycleMod(season,4),progress=phase-season;
 const mix=climateEase((progress-.78)/.44)-climateEase((.22-progress)/.44),next=cycleMod(i+Math.sign(mix),4);
 return {season,i,progress,mix,next,thermal:climateMix([11,23,12,-6][i],[11,23,12,-6][next],Math.abs(mix))};
}
const dailyThermal=day=>Math.cos((day-.57)*Math.PI*2)*4;
// Precipitation is a forecast, not a guarantee of the phase on the ground.
function groundSnowAtBoundary(slot,frontAt,phaseOfDay,intensity){
 let cover=0;
 for(let n=Math.max(0,slot-24);n<slot;n++){
  const day=(n+.5)/4,k=frontAt(n).kind;
  const t=seasonalThermal(phaseOfDay(day)).thermal+dailyThermal(day)+skyTypes[k][7]*intensity;
  const snowfall=k==='hail'?0:skyWater(k)*intensity*frozenShare(t);
  cover=climateClamp(cover+snowfall*.16-Math.max(0,t)*.014);
 }
 return cover;
}
function effectiveSky(raw,rain,snow,hail,t){
 if(hail>.025)return 'hail';
 if(snow>.025){
  if(rain>.025)return 'sleet';
  return raw==='blizzard'?'blizzard':'snow';
 }
 if(rain>.025){
  if(raw==='thunder'||raw==='drizzle'||raw==='heavy')return raw;
  return raw==='blizzard'?'heavy':'rain';
 }
 if(raw==='icefog')return t>0?'fog':'icefog';
 if(raw==='frost')return t>0?'clear':'frost';
 return skyWater(raw)>0?'overcast':raw;
}
export function realmClimate(s){
 const day=Math.max(0,(realmSolarClock(s)||0)/DAY),phase=climatePhase(s,day);
 const {season,i,progress,mix,next,thermal}=seasonalThermal(phase);
 const slot=climateSlot(day),age=day*4-slot,transition=climateEase(age/.20),intensity=realmOption(s,'weatherIntensity');
 const key=[s.seed,slot,intensity,realmOption(s,'seasonLengthDays'),s.seasonAnchor?.day,s.seasonAnchor?.phase,s.worldCalendar?.offset,s.worldCalendar?.devMinuteOffset].join('/');
 let v=climateHistory.get(s);
 if(v?.key!==key){
  // Let the active seeded weather block finish on migrated saves rather
  // than replacing a rainstorm or blizzard when the player updates.
  const carry=worldCalendarOn(s)?s.worldCalendar.legacyWeather:null;
  const phaseOfDay=d=>carry&&Math.floor(d*4)<carry.until?legacyPhase(d,carry,carry.length):climatePhase(s,d);
  const frontAt=n=>weatherFrontForSlot(s,n,phaseOfDay);
  v={key,current:frontAt(slot),prior:frontAt(Math.max(0,slot-1)),
   snowBefore:intensity?groundSnowAtBoundary(slot,frontAt,phaseOfDay,intensity):0,
   snowAfter:intensity?groundSnowAtBoundary(slot+1,frontAt,phaseOfDay,intensity):0};
  climateHistory.set(s,v);
 }
 const {current,prior}=v,raw=transition<.5?prior:current,a=prior.kind,b=current.kind;
 const get=j=>climateMix(skyTypes[a][j],skyTypes[b][j],transition)*intensity;
 const air=thermal+get(7)+dailyThermal(day),temperature=Math.round(air);
 const available=climateMix(skyWater(a),skyWater(b),transition)*intensity;
 const hail=climateMix(a==='hail'?skyTypes.hail[3]:0,b==='hail'?skyTypes.hail[3]:0,transition)*intensity;
 const snow=(available-hail)*frozenShare(air),rain=available-hail-snow;
 const kind=intensity===0?'clear':effectiveSky(raw.kind,rain,snow,hail,air);
 const severity=kind==='blizzard'||kind==='hail'||kind==='thunder'||kind==='heatwave'?'severe':kind==='heavy'?'strong':'ordinary';
 const front=intensity===0?null:{...raw,kind,name:skyTypes[kind][0],severity,wet:rain+snow+hail>.025};
 const snowCover=climateMix(v.snowBefore,v.snowAfter,age);
 const fixed=worldCalendarOn(s),span=fixed?seasonalDay(day+s.worldCalendar.offset):null;
 return {season:ASHEN_SEASONS[i],index:i,blendTo:next,blend:Math.abs(mix),year:fixed?ordinalDate(Math.floor(day)+s.worldCalendar.offset).year:Math.floor(season/4)+1,day:span?.day??Math.floor(progress*realmOption(s,'seasonLengthDays'))+1,
  length:span?.length??realmOption(s,'seasonLengthDays'),progress,slot,kind,front,weather:skyTypes[kind][0],temperature,
  cloud:get(1),rain,snow,hail,wind:get(4),fog:get(5),lightning:get(6),snowCover};
}
export function realmPlantWeather(s){
 if(s.calendar?.version!==1)return {food:1,regrow:1};
 const c=realmClimate(s),intensity=realmOption(s,'seasonalGrowth');
 const mult=values=>1+(climateMix(values[c.index],values[c.blendTo],c.blend)-1)*intensity;
 return {food:Math.max(.20,mult([1,1.32,1.24,.5])),regrow:Math.max(.25,mult([1.25,1.12,.88,.53]))};
}
const blend=(a,b,t)=>a+(b-a)*t;
function noise(seed,x,y,span,k){
 const u=x/span,v=y/span,a=Math.floor(u),b=Math.floor(v),s=u-a,t=v-b;
 const f=s*s*(3-2*s),g=t*t*(3-2*t);
 return blend(blend(hash(seed,a,b,k),hash(seed,a+1,b,k),f),blend(hash(seed,a,b+1,k),hash(seed,a+1,b+1,k),f),g);
}
// Independent position-seeded gradient noise for geography generation 4.
// Quintic blending matches both derivatives where gradient cells meet. World
// coordinates, including negative tiles and annexed charts, do not repeat
// every 256 lattice points and never depend on render or chunk load order.
const gradientDiagonal=Math.SQRT1_2;
function gradientDot(seed,i,j,salt,x,y){
 switch(Math.floor(hash(seed,i,j,salt)*8)){
 case 0:return x;
 case 1:return -x;
 case 2:return y;
 case 3:return -y;
 case 4:return (x+y)*gradientDiagonal;
 case 5:return (x-y)*gradientDiagonal;
 case 6:return (y-x)*gradientDiagonal;
 default:return -(x+y)*gradientDiagonal;
 }
}
const gradientFade=t=>t*t*t*(t*(t*6-15)+10);
export function perlinField(seed,x,y,span,salt){
 // Rotate the lattice and give each channel a fractional phase so
 // different field scales don't line up with one another or the tile grid.
 const u=(.8944271909999159*x+.4472135954999579*y)/span+(salt*.413%1);
 const v=(.8944271909999159*y-.4472135954999579*x)/span+(salt*.271%1);
 const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
 const fx=gradientFade(a),fy=gradientFade(b);
 const west=blend(gradientDot(seed,i,j,salt,a,b),gradientDot(seed,i+1,j,salt,a-1,b),fx);
 const east=blend(gradientDot(seed,i,j+1,salt,a,b-1),gradientDot(seed,i+1,j+1,salt,a-1,b-1),fx);
 return .5+.68*blend(west,east,fy);
}
const mapNoise=(seed,x,y,span,salt,gen)=>gen>=4?perlinField(seed,x,y,span,salt):noise(seed,x,y,span,salt);
// Generation 5 stretches the geographic fields, not the playable tile grid.
// The fine octaves remain local, preserving town lots, shores and foothills.
const continentOrigins=new Map();
function continentalMass(seed,x,y){
 return .65*perlinField(seed,x,y,12160,81)+.25*perlinField(seed,x,y,4560,82)+.10*perlinField(seed,x,y,1520,83);
}
function continentOrigin(seed){
 const found=continentOrigins.get(seed);if(found)return found;
 let best=[0,0],bestScore=Infinity;
 for(let i=0;i<20;i++){
  const x=i?Math.round((hash(seed,i,5,861)-.5)*48000):0;
  const y=i?Math.round((hash(seed,i,5,862)-.5)*48000):0;
  const h=continentalMass(seed,x,y);
  const shoulders=Math.min(continentalMass(seed,x-540,y),continentalMass(seed,x+540,y),
   continentalMass(seed,x,y-540),continentalMass(seed,x,y+540));
  const score=Math.abs(h-.55)+4*Math.max(.49-shoulders,0);
  if(score<bestScore){best=[x,y];bestScore=score;}
  if(h>=.53&&h<=.60&&shoulders>=.51)break;
 }
 if(continentOrigins.size>=128)continentOrigins.delete(continentOrigins.keys().next().value);
 continentOrigins.set(seed,best);return best;
}
// Version 7 selects its own origin and never applies its new geology to an
// existing seed chart. Atlas parcels keep their original generation as well.
const strataOrigins=new Map();
function strataOrigin(seed,gen=7){
 if(gen>=11)return strataOrigin(seed,10);
 const key=seed+'/'+gen;
 if(strataOrigins.has(key))return strataOrigins.get(key);
 let winner=[0,0],score=Infinity;
 const height=(x,y)=>strataGeography(seed,x,y,0,0,false,gen).h;
 for(let i=0;i<(gen>=8?56:18);i++){
  const x=Math.round((hash(seed,i,9,11061)-.5)*56000),y=Math.round((hash(seed,i,9,11062)-.5)*56000);
  const h=height(x,y);
  let value;
  if(gen>=8){
   // Choose an inland clearing on a real coastal province. The starter
   // basin and initial walk are dry, with coastline within travelling range.
   const near=104,far=475;
   const ground=Math.min(height(x-near,y),height(x+near,y),height(x,y-near),height(x,y+near));
   const coast=Math.min(height(x-far,y),height(x+far,y),height(x,y-far),height(x,y+far));
   value=Math.abs(.493-h)+4*Math.max(0,.432-ground)+2.6*Math.max(0,.457-h)+1.9*Math.max(0,coast-.369);
  }else{
   const shore=Math.min(height(x-460,y),height(x+460,y),height(x,y-460),height(x,y+460));
   value=Math.abs(.55-h)+3*Math.max(0,.47-shore);
  }
  if(value<score){winner=[x,y];score=value;}
  if(score<(gen>=8?.018:.023))break;
 }
 if(strataOrigins.size>=128)strataOrigins.delete(strataOrigins.keys().next().value);
 strataOrigins.set(key,winner);return winner;
}
export function realmStrataGeography(seed,x,y,channels=true,gen=7){
 const [u,v]=strataOrigin(seed,gen);
 return strataGeography(seed,x,y,u,v,channels,gen);
}
function strataRegionalOutline(seed,x,y,gen){
 const {h}=realmStrataGeography(seed,x,y,false,gen);
 return h<.38?'ocean':h>.78?'peak':'grass';
}
export function realmStrataClimate(seed,x,y,h=null,gen=7){
 const [u,v]=strataOrigin(seed,gen);
 return strataEnvironment(seed,x,y,u,v,h,gen);
}
function worldWetness(seed,x,y,gen){
 if(gen>=7)return realmStrataClimate(seed,x,y,null,gen).humidity;
 if(gen<5)return mapNoise(seed,x,y,35,4,gen);
 return .69*perlinField(seed,x,y,1190,4)+.26*perlinField(seed,x,y,480,44)+.05*perlinField(seed,x,y,65,45);
}
function worldStream(seed,x,y,gen){
 if(gen>=7){
  const river=realmStrataGeography(seed,x,y,true,gen).river;
  return river?.source>.29?.49+.016*river.distance/river.width:.72;
 }
 if(gen<5)return mapNoise(seed,x,y,55,5,gen);
 const low=perlinField(seed,x,y,245,5);
 return low+.21*(perlinField(seed,x,y,39,51)-.5);
}
function continentalHeight(seed,x,y,gen){
 if(gen<4)return noise(seed,x,y,128,1)*.53+noise(seed,x,y,43,2)*.32+noise(seed,x,y,10,3)*.15;
 if(gen>=5){
  const [ox,oy]=continentOrigin(seed);
  const macro=continentalMass(seed,x+ox,y+oy)-.5;
  const detail=.060*(perlinField(seed,x,y,215,84)-.5)+.028*(perlinField(seed,x,y,49,86)-.5)+.012*(perlinField(seed,x,y,12,85)-.5);
  return .484+1.61*macro+detail;
 }
 // Ocean basins and continents have long wavelengths. Finer octaves give
 // them coastlines, rolling highlands and local relief without checkerboarding.
 const h=perlinField(seed,x,y,1216,81)*.62+perlinField(seed,x,y,453,82)*.22+perlinField(seed,x,y,152,83)*.10;
 return 1.43*(h+perlinField(seed,x,y,47,84)*.047+perlinField(seed,x,y,12,85)*.013-.5)+.484;
}

// A stitched atlas uses world-coordinate rectangles, indexed by the small number of
// annexes, without copying generated terrain into the persistent save.
const ATLAS_COAST=12;
function atlasHere(s,x,y){
 const areas=s?.atlas;if(!areas?.length)return null;
 for(const a of areas){
  if(x>=(a.west??a.l)&&x<(a.east??a.r)&&y>=(a.north??a.t)&&y<(a.south??a.b))return a;
 }
 return null;
}
export function sameRealmLand(s,a,b){
 return !s.atlas?.length||atlasHere(s,a.x,a.y)===atlasHere(s,b.x,b.y);
}
function atlasDepth(a,x,y){return Math.min(x-a.l,a.r-1-x,y-a.t,a.b-1-y);}
function atlasCell(a,x,y){
 return {x:x-a.dx,y:y-a.dy,seed:a.seed};
}
export function realmLocalCoordinates(s,x,y){
 const a=atlasHere(s,x,y);
 return a?atlasCell(a,x,y):{seed:s.seed,x,y};
}
function atlasSite(a,q){
 if(!q)return null;
 const x=q.x+a.dx,y=q.y+a.dy;if(atlasDepth(a,x,y)<ATLAS_COAST+4)return null;
 const [cx,cy]=chunkAt(x,y);
 return {...q,id:cellKey(cx,cy),cx,cy,x,y};
}
// A small, lazy working set keyed by seed, generator, layer and chunk.
// Cached samples are immutable: terraforming and plate offsets stay outside.
const proceduralChunks=new Map();
let lastProceduralKey,lastProceduralChunk;
function proceduralSample(seed,x,y,gen,layer,calculate){
 const cx=Math.floor(x/SIDE),cy=Math.floor(y/SIDE);
 const key=seed+'/'+gen+'/'+layer+'/'+cx+'/'+cy;
 let chunk=key===lastProceduralKey?lastProceduralChunk:proceduralChunks.get(key);
 if(key!==lastProceduralKey){
  if(!chunk)chunk=new Array(SIDE*SIDE);
  else proceduralChunks.delete(key);
  proceduralChunks.set(key,chunk);
  if(proceduralChunks.size>384)proceduralChunks.delete(proceduralChunks.keys().next().value);
  lastProceduralKey=key;lastProceduralChunk=chunk;
 }
 const i=(Math.floor(y)-cy*SIDE)*SIDE+Math.floor(x)-cx*SIDE;
 return chunk[i]??(chunk[i]=calculate());
}
export function naturalRealmTerrain(s,x,y){
 const a=atlasHere(s,x,y);
 if(a){
  const w=atlasDepth(a,x,y);
  if(w<ATLAS_COAST/2)return 'ocean';
  const q=atlasCell(a,x,y),kind=terrain(q.seed,q.x,q.y,a.gen??1);
  if(w<ATLAS_COAST)return kind==='ocean'?'ocean':'sand';
  return mountainBiome(s,x,y,kind);
 }
 return mountainBiome(s,x,y,terrain(s.seed,x,y,s.settlementGen??1));
}
export function terrain(seed,x,y,gen=1){
 if(typeof seed==='object')return surveyedRiverTerrain(seed,x,y,naturalRealmTerrain(seed,x,y));
 if(Number.isInteger(x)&&Number.isInteger(y))
  return proceduralSample(seed,x,y,gen,'terrain',()=>proceduralTerrain(seed,x,y,gen));
 return proceduralTerrain(seed,x,y,gen);
}
// The outer river shelf exists only after a successful terrain survey.
function surveyedRiverTerrain(s,x,y,kind){
 if((s.waterPacking===40||s.waterPacking===80)&&s.riverBeds&&(kind==='grass'||kind==='forest'||kind==='hill')&&
    s.riverBeds[cellKey(Math.floor(x),Math.floor(y))])return 'river';
 return kind;
}
export function riverShoulderWidth(s,x,y,kind){
 if(kind!=='grass'&&kind!=='forest'&&kind!=='hill')return null;
 const a=atlasHere(s,x,y),u=x-(a?.dx??0),v=y-(a?.dy??0);
 if(a&&atlasDepth(a,x,y)<ATLAS_COAST+1)return null;
 const seed=a?.seed??s.seed,gen=(a?a.gen:s.settlementGen)??1;
 if(gen>=7){
  const river=realmStrataGeography(seed,u+.5,v+.5,true,gen).river;
  return river?.wet?Math.max(0,Math.min(1,river.distance/river.width)):null;
 }
 const gap=Math.abs(worldStream(seed,u,v,gen)-.49);
 if(gap>=.027||worldWetness(seed,u,v,gen)<.42)return null;
 // Only widen a natural river, one bank tile out, never grow an isolated
 // puddle or let newly surveyed tiles trigger more widening over time.
 let river=false;
 for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){
  if(terrain(seed,u+dx,v+dy,gen)==='river'){river=true;break;}
 }
 return river?Math.min(1,Math.max(0,(gap-.016)/.011)):null;
}
function proceduralTerrain(seed,x,y,gen){
 if(gen>=7){
  const q=realmStrataGeography(seed,x,y,true,gen);
  if(q.h<.38)return 'ocean';
  if(q.river?.wet)return 'river';
  if(q.h<.414)return 'sand';
  if(q.h>.78)return 'peak';
  if(q.h>.68)return 'hill';
  const c=realmStrataClimate(seed,x,y,q.h,gen);
  return c.humidity>.51&&c.temperature>.23?'forest':'grass';
 }
 const d=Math.hypot(x,y), anchor=Math.max(0,Math.min(1,(70-d)/38));
 const height=continentalHeight(seed,x,y,gen);
 const h=height*(1-anchor)+(.52+.09*mapNoise(seed,x,y,18,22,gen))*anchor;
 const wet=worldWetness(seed,x,y,gen),streams=worldStream(seed,x,y,gen);
 if(h<.38)return 'ocean';
 if(h<.414)return 'sand';
 if(d>7&&h<.70&&Math.abs(streams-.49)<.016&&wet>.44)return 'river';
 if(h>.78)return 'peak';
 if(h>.68)return 'hill';
 return wet>(gen>=5?.52:.55)?'forest':'grass';
}
function mountainBiome(s,x,y,kind){
 if(kind==='ocean'||kind==='sand'||kind==='river'||kind==='peak')return kind;
 const g=geologyAt(s,x,y);
 if(!g)return kind;
 const a=atlasHere(s,x,y),wx=Math.floor(x)+.5,wy=Math.floor(y)+.5,u=wx-(a?.dx??0),v=wy-(a?.dy??0);
 if(Math.hypot(u,v)<68&&!g.faults?.length)return kind;
 const h=geologyBed(g,a?.seed??s.seed,u,v,wx,wy,(a?a.gen:s.settlementGen)??1);
 if(h>3.18)return 'peak';
 return h>2.05?'hill':kind;
}
// A read-only ecological layer: existing maps and resource coordinates do not move.
export const REALM_BIOMES={
 meadow:{name:'Open meadow',ground:[.66,.58,.32],trees:['oak','aspen'],shrub:'serviceberry'},
 woodland:{name:'Mixed woodland',ground:[.36,.43,.27],trees:['oak','birch'],shrub:'blackberry'},
 riparian:{name:'Riverbank woodland',ground:[.27,.44,.33],trees:['alder','willow'],shrub:'salmonberry'},
 montane:{name:'Montane forest',ground:[.37,.45,.42],trees:['spruce','aspen'],shrub:'huckleberry'},
 alpine:{name:'Alpine rock',ground:[.49,.51,.49],trees:['spruce','aspen'],shrub:'huckleberry'},
 coldwood:{name:'Cold conifer woodland',ground:[.40,.48,.44],trees:['spruce','birch'],shrub:'huckleberry'},
 dryfield:{name:'Dry steppe',ground:[.68,.60,.40],trees:['oak','aspen'],shrub:'serviceberry'},
 wetland:{name:'Sheltered wetland',ground:[.29,.45,.35],trees:['willow','alder'],shrub:'salmonberry'},
 coast:{name:'Coastal strand',ground:[.73,.64,.45],trees:['willow','alder'],shrub:'salmonberry'},
 water:{name:'Open water',ground:null,trees:[],shrub:null}
};
export const REALM_FLORA={
 oak:{name:'Oak',shape:'round',scale:1.10},birch:{name:'Birch',shape:'narrow',scale:1.03},aspen:{name:'Aspen',shape:'narrow',scale:.87,bark:'#d0c7ab'},
 alder:{name:'Alder',shape:'round',scale:.86,bark:'#696659'},willow:{name:'Willow',shape:'droop',scale:1.04},spruce:{name:'Spruce',shape:'cone',scale:1.11},
 blackberry:{name:'Blackberry bramble',fruit:'blackberry',berry:'#3d294a',form:'bramble'},
 salmonberry:{name:'Salmonberry shrub',fruit:'salmonberry',berry:'#f1a451',form:'canes'},
 huckleberry:{name:'Huckleberry shrub',fruit:'huckleberry',berry:'#525b9b',form:'low'},
 wildgrain:{name:'Wild rye',fruit:'grain',berry:'#e5bd5f',form:'grain'},
 serviceberry:{name:'Serviceberry shrub',fruit:'serviceberry',berry:'#703d66',form:'upright'}
};
function ecologicalBed(seed,x,y,gen,kind){
 if(kind==='ocean'||kind==='river')return kind==='ocean'?'water':'riparian';
 if(kind==='sand')return 'coast';
 if(kind==='peak')return 'alpine';
 if(gen>=7){
  const {h,river}=realmStrataGeography(seed,x,y,true,gen);
  const {humidity,temperature}=realmStrataClimate(seed,x,y,h,gen);
  if(river&&river.distance<river.width*2&&river.source>.31)return 'riparian';
  if(kind==='hill')return temperature<.26?'coldwood':'montane';
  if(h<.59&&humidity>.655)return 'wetland';
  if(temperature<.38&&humidity>.47)return 'coldwood';
  if(humidity<.39)return 'dryfield';
  return humidity>.51?'woodland':'meadow';
 }
 const wet=worldWetness(seed,x,y,gen);
 const chill=.67*perlinField(seed,x,y,620,832)+.33*perlinField(seed,x,y,190,834);
 if(kind==='hill'||(kind==='forest'&&chill>.512))return 'montane';
 if(wet>.48&&Math.abs(worldStream(seed,x,y,gen)-.49)<.040)return 'riparian';
 return kind==='forest'||wet>.53?'woodland':'meadow';
}
export function realmBiomeAt(s,x,y,kind=null){
 if(s.biomeEcology!==1)return null;
 const a=atlasHere(s,x,y),q=a?atlasCell(a,x,y):{seed:s.seed,x,y},gen=(a?.gen??s.settlementGen)??1;
 return ecologicalBed(q.seed,q.x,q.y,gen,kind??terrain(s,x,y));
}
function floraFor(s,x,y,kind,saved){
 if(s.biomeEcology!==1||kind!=='bush'&&!timberKind(kind))return null;
 const existing=saved?.species;
 if(typeof existing==='string'&&Object.hasOwn(REALM_FLORA,existing))return existing;
 const region=realmBiomeAt(s,x,y),q=REALM_BIOMES[region];
 if(kind==='bush'){
  const loc=realmLocalCoordinates(s,x,y);
  return (atlasHere(s,x,y)?.surfaceGrain??s.surfaceGrain)===1&&region==='meadow'&&hash(loc.seed,loc.x,loc.y,448)<.55?'wildgrain':q.shrub;
 }
 if(!q.trees.length)return null;
 const loc=realmLocalCoordinates(s,x,y);
 return q.trees[Number(hash(loc.seed,loc.x,loc.y,831)>(region==='montane'?.77:.63))];
}
export const waterTile=k=>k==='ocean'||k==='river';
const noun=['Cross','Hollow','Bridge','Stead','Reach','Ford','Watch','Haven'];
const adj=['Ash','Willow','Briar','Fox','Iron','Moon','Thorn','Alder'];
const REGIONAL_CHUNKS=14, regionalCache=new Map(), regionalRoadCache=new Map(), regionalStrokeCache=new Map();
// New realms use a wider settlement chart, without changing terrain scale
// or moving any settlement already identified by an older generator.
export const realmSettlementSpacing=g=>g>=6?3:1;
const continentalSpan=g=>96*realmSettlementSpacing(g);
const regionFor=(v,g)=>g>=3?Math.floor((v+continentalSpan(g)/2)/continentalSpan(g)):Math.floor(v/REGIONAL_CHUNKS);
function continentSites(seed,rx,ry,gen){
 const key=gen+'/'+seed+'/'+cellKey(rx,ry);if(regionalCache.has(key))return regionalCache.get(key);
 const out=[],spacing=realmSettlementSpacing(gen),span=continentalSpan(gen),m=span/2;
 const pick=(salt,index=0)=>hash(seed,rx+Math.imul(index+1,7417),ry,salt);
 const valid=(cx,cy)=>{
  if(Math.abs(cx-rx*span)>m-5*spacing||Math.abs(cy-ry*span)>m-5*spacing)return null;
  const x=cx*SIDE+8.5,y=cy*SIDE+8.5;
  if(Math.hypot(x,y)<62*spacing||out.some(q=>distance(q,{x,y})<72*spacing))return null;
  const dryGround=[[0,0],[5,0],[-5,0],[0,5],[0,-5]];
  if(gen>=7){
   // This chart is only a lead to a settlement. Exact local lots use the
   // fine channel geometry, while broad regional discovery must not simulate
   // thousands of distant river routes just to reveal a single road tile.
   const heights=dryGround.map(([a,b])=>realmStrataGeography(seed,x+a,y+b,false,gen).h);
   if(heights[0]<.43||heights[0]>.71||heights.filter(h=>h>=.41&&h<=.73).length<4)return null;
  }else{
   const dry=dryGround.filter(([a,b])=>['grass','forest','sand','hill'].includes(terrain(seed,x+a,y+b,gen))).length;
   if(dry<4||waterTile(terrain(seed,x,y,gen)))return null;
  }
  return {cx,cy,x,y};
 };
 const add=(markX,markY,role,order,hub=null)=>{
  for(let i=0;i<85;i++){
   const r=i?spacing*Math.min(44,Math.sqrt(i)*4.8):0,a=i*2.399963+pick(409,order)*Math.PI*2;
   const q=valid(markX+Math.round(Math.cos(a)*r),markY+Math.round(Math.sin(a)*r));
   if(!q)continue;
   // Do not seed a dependent settlement across a wide sea from its hub.
   // Keep the exact road search lazy; the inexpensive marine screen only
   // fires while creating regions, not when a renderer asks for a tile.
   if(hub&&spacing>1&&!regionalLandScreen((x,y)=>gen>=7?strataRegionalOutline(seed,x,y,gen):terrain(seed,x,y,gen),hub,q))continue;
   const {cx,cy}=q;
   const roll=gen>=4?Math.min(.999,Math.max(0,.52+(perlinField(seed,q.x,q.y,380,392)-.5)*2.1+(hash(seed,cx,cy,392)-.5)*.26)):hash(seed,cx,cy,392);
   const stage=role==='hub'?(roll>.54?'flourishing':roll>.22?'established':'growing'):
    roll<.27?'founding':roll<.58?'growing':roll<.85?'established':'flourishing';
   const kind=role==='hub'?(stage==='flourishing'?'city':'town'):
    stage==='founding'?'camp':stage==='growing'&&roll<.46?'farm':'village';
   out.push({...q,id:cellKey(cx,cy),rx,ry,role,name:adj[Math.floor(hash(seed,cx,cy,390)*8)]+noun[Math.floor(hash(seed,cx,cy,391)*8)].toLowerCase(),kind,stage});
   return q;
  }
 };
 const ox=rx*span,oy=ry*span;
 // A rumoured local stopping point keeps the starting frontier playable.
 if(!rx&&!ry){
  const a=pick(415)*Math.PI*2,r=spacing*(5+Math.floor(pick(416)*6));
  add(Math.round(Math.cos(a)*r),Math.round(Math.sin(a)*r),'satellite',0);
 }
 const core=add(ox+spacing*Math.floor((pick(394)-.5)*69),oy+spacing*Math.floor((pick(395)-.5)*69),'hub',1);
 if(core)for(let i=2;i<4;i++){
  if(i===3&&pick(417,i)<.23)continue;
  const a=pick(418,i)*Math.PI*2,r=spacing*(5+Math.floor(Math.pow(pick(419,i),.84)*52));
  add(core.cx+Math.round(Math.cos(a)*r),core.cy+Math.round(Math.sin(a)*r),'satellite',i,core);
 }
 if(regionalCache.size>=1024)regionalCache.delete(regionalCache.keys().next().value);
 regionalCache.set(key,out);return out;
}
function regionSites(seed,rx,ry,gen=2){
 if(gen>=3)return continentSites(seed,rx,ry,gen);
 const key=seed+'/'+cellKey(rx,ry);if(regionalCache.has(key))return regionalCache.get(key);
 const out=[],ox=rx*REGIONAL_CHUNKS,oy=ry*REGIONAL_CHUNKS;
 const salt=(r,k)=>hash(seed,rx+Math.imul(r,7417),ry,k);
 function add(markX,markY,role,order){
  const candidates=[{x:markX,y:markY}];
  for(let d=1;d<=4;d++)for(const [x,y] of [[d,0],[-d,0],[0,d],[0,-d],[d,d],[-d,d],[d,-d],[-d,-d]])candidates.push({x:markX+x,y:markY+y});
  for(const c of candidates){
   const cx=c.x,cy=c.y,id=cellKey(cx,cy);
   const margin=role==='hub'?4:2;
   if(cx<ox+margin||cy<oy+margin||cx>=ox+REGIONAL_CHUNKS-margin||cy>=oy+REGIONAL_CHUNKS-margin)continue;
   if(out.some(q=>Math.hypot(cx-q.cx,cy-q.cy)<4.5))continue;
   const x=cx*SIDE+7.5+Math.floor(hash(seed,cx,cy,388)*3),y=cy*SIDE+7.5+Math.floor(hash(seed,cx,cy,389)*3);
   if(Math.hypot(x,y)<64)continue;
   const dry=[[0,0],[4,0],[-4,0],[0,4],[0,-4]].filter(([u,v])=>{const t=terrain(seed,x+u,y+v);return !waterTile(t)&&t!=='peak';}).length;
   if(dry<4||waterTile(terrain(seed,x,y)))continue;
   const roll=hash(seed,cx,cy,392),stage=role==='hub'?(roll>.57?'flourishing':roll>.23?'established':'growing'):
    roll<.31?'founding':roll<.60?'growing':roll<.87?'established':'flourishing';
   const kind=role==='hub'?(stage==='flourishing'?'city':'town'):
    stage==='founding'?'camp':stage==='growing'&&roll<.48?'farm':'village';
   out.push({id,cx,cy,rx,ry,role,name:adj[Math.floor(hash(seed,cx,cy,390)*8)]+noun[Math.floor(hash(seed,cx,cy,391)*8)].toLowerCase(),kind,stage,x,y});return;
  }
 }
 add(ox+5+Math.floor(salt(0,394)*4),oy+5+Math.floor(salt(0,395)*4),'hub',0);
 if(salt(1,396)>.32)add(ox+2+Math.floor(salt(1,397)*2),oy+2+Math.floor(salt(1,398)*2),'satellite',1);
 if(salt(2,396)>.46)add(ox+10+Math.floor(salt(2,397)*2),oy+10+Math.floor(salt(2,398)*2),'satellite',2);
 if(rx===0&&ry===0&&!out.some(q=>q.role==='satellite'))add(ox+4,oy+2,'satellite',3);
 if(regionalCache.size>=1024)regionalCache.delete(regionalCache.keys().next().value);
 regionalCache.set(key,out);return out;
}
export function sitesFor(seed,cx,cy,gen=1){
 if(typeof seed==='object'){
  const a=atlasHere(seed,cx*SIDE,cy*SIDE);
  if(a)return atlasSite(a,sitesFor(a.seed,cx-a.dx/SIDE,cy-a.dy/SIDE,a.gen));
  const frontier=seed.frontier?.sites?.[cellKey(cx,cy)];if(frontier)return frontier;
  gen=seed.settlementGen;seed=seed.seed;
 }
 if(gen>=7&&Math.hypot(cx*SIDE+8.5,cy*SIDE+8.5)<62*realmSettlementSpacing(gen))return null;
 if(gen>=2)return regionSites(seed,regionFor(cx,gen),regionFor(cy,gen),gen).find(q=>q.cx===cx&&q.cy===cy)??null;
 if(cx===1&&cy===0)return {id:'1,0',kind:'village',name:'Willowcross',x:22.5,y:3.5};
 if(cx===0&&cy===1)return {id:'0,1',kind:'farm',name:'Alderstead',x:3.5,y:22.5};
 if(cx===0&&cy===0||hash(seed,cx,cy,9)>.12)return null;
 const x=cx*SIDE+5+Math.floor(hash(seed,cx,cy,10)*6),y=cy*SIDE+5+Math.floor(hash(seed,cx,cy,11)*6);
 if(!['grass','forest','sand'].includes(terrain(seed,x,y)))return null;
 const r=hash(seed,cx,cy,12),kind=r<.12?'city':r<.30?'town':r<.69?'village':'farm';
 return {id:cellKey(cx,cy),name:adj[Math.floor(hash(seed,cx,cy,13)*8)]+noun[Math.floor(hash(seed,cx,cy,14)*8)].toLowerCase(),kind,x:x+.5,y:y+.5};
}
// A natural resource is sampled on the actual half-tile axial lattice.
// One root per old parent slot preserves harvest IDs, sparse depletion,
// worker assignments, and density. Interior anchors keep trunk radius
// inside that slot, so cover queries need not touch neighboring props.
const hexResourceAnchors=new Map(),HEX_RESOURCE_PAD=.215;
export function resourceHexAnchor(seed,x,y){
 const key=seed+'/'+cellKey(x,y),known=hexResourceAnchors.get(key);
 if(known)return known;
 const step=TERRAIN_HEX_RADIUS*1.5,width=.5;
 let a=null,pick=Infinity;
 for(let r=Math.ceil((y+HEX_RESOURCE_PAD)/step-1e-9);r<=Math.floor((y+1-HEX_RESOURCE_PAD)/step+1e-9);r++){
  for(let q=Math.ceil((x+HEX_RESOURCE_PAD)/width-r/2-1e-9);q<=Math.floor((x+1-HEX_RESOURCE_PAD)/width-r/2+1e-9);q++){
   const roll=hash(seed,q,r,104381);
   if(roll<pick){pick=roll;a={q,r,...hexCenter(q,r,TERRAIN_HEX_RADIUS)};}
  }
 }
 if(hexResourceAnchors.size>=49152){let i=0;for(const k of hexResourceAnchors.keys()){hexResourceAnchors.delete(k);if(++i>=4096)break;}}
 hexResourceAnchors.set(key,a);return a;
}
// Patch fields are continuous in world coordinates, not tied to simulation
// chunks. Their independent scales give groves, thickets and outcrops
// different shapes, with a little tile-level variation at their edges.
const resourcePatchCache=new Map();
function resourcePatch(seed,x,y,t,r,gen,rich,anchor=null){
 if(gen>=7){
  const pivotX=anchor?.x??x+.5,pivotY=anchor?.y??y+.5,q=realmStrataGeography(seed,pivotX,pivotY,true,gen),
   c=realmStrataClimate(seed,pivotX,pivotY,q.h,gen),n=strataResourceMaps(seed,pivotX,pivotY);
  if(t==='ocean'||t==='river'||q.river?.wet)return null;
  if(gen>=11&&pivotX*pivotX+pivotY*pivotY>32*32){
   const crust=crustMotion(seed,pivotX,pivotY);
   const fracture=terrainFade((crust.shear+crust.rift+.45*crust.rise)/1.7);
   const riparian=q.river?terrainFade(1-q.river.distance/(3*q.river.width)):0;
   const moisture=c.humidity+.22*riparian;
   if(fracture>.22&&moisture>.50&&r>.989&&t!=='peak')return 'spring';
   if(n.outcrop>.34-.15*fracture&&n.canopy<.20)return 'stone';
   if(t!=='hill'&&t!=='grass'&&t!=='forest'||c.temperature<.09)return null;
   const woodland=n.stand+.20*n.canopy+.29*(moisture-.48)-.09*fracture;
   // Broad, seed-specific old-growth stands feather into ordinary groves.
   // Keep the initial settlement clearing, dry climates and exposed highlands
   // out of the dense canopy. A few natural gaps remain walkable.
   const grove=terrainFade((strataFractal(seed,pivotX,pivotY,52,11831,3)-.055)/.155)
    *terrainFade((moisture-.36)/.10)*terrainFade((c.temperature-.14)/.14)
    *(t==='hill'?.80:1)*terrainFade((Math.hypot(pivotX,pivotY)-32)/24);
   if(woodland>(t==='forest'?(rich?.15:.20):t==='hill'?.36:.275)||
      grove>.05&&r<grove*.89)return 'tree';
   if(n.shrubs+.17*n.canopy+.23*(moisture-.46)>.215&&n.stand>-.15)return 'bush';
   return null;
  }
  if((t==='hill'||t==='forest')&&r>.997&&c.humidity>.48)return 'spring';
  // Small loose stones are still useful for an initial tool. Mineral finds
  // belong to excavated geology, not to the vegetation map.
  if(n.outcrop>(t==='hill'||t==='peak'?.355:.422)&&n.canopy<.17)return 'stone';
  if(!['forest','grass','hill'].includes(t)||c.temperature<.09)return null;
  const treeline=t==='hill'?.077:0;
  if(n.stand>(t==='forest'?(rich?.155:.215):.285)-.20*n.canopy+treeline+(c.humidity<.39?.10:0))return 'tree';
  if(n.shrubs>.218-.20*n.canopy+(c.humidity<.4?.073:0)&&n.stand>-.1)return 'bush';
  return null;
 }
 let node=null;
 const woods=t==='forest'||t==='grass';
 if((t==='hill'||t==='forest')&&r>.997)node='spring';
 else if((t==='hill'||t==='sand'||t==='grass'||t==='peak')&&
  mapNoise(seed,x,y,4,456,gen)+(r-.5)*(gen>=4?.04:.08)>(gen>=4?
   (t==='hill'||t==='peak'?.68:.74):(t==='hill'||t==='peak'?.76:.83)))node='stone';
 else if(woods){
  // The broad woodland field groups stands into forests; the smaller
  // field breaks up the canopy into distinct groves and clearings.
  const canopy=mapNoise(seed,x,y,20,452,gen);
  const stand=mapNoise(seed,x,y,3.6,453,gen)+(r-.5)*(gen>=4?.04:.10);
  if(stand>(gen>=4?(t==='forest'?.665:.725):(t==='forest'?.74:.85))-.26*(canopy-.5))node='tree';
  else if(t==='forest'||canopy>.49){
   // Independent small pockets give groves understory without creating
   // large continuous shrub fields. Favor forest and tree-cluster edges.
   const understory=mapNoise(seed,x,y,2.25,454,gen)+(r-.5)*(gen>=4?.02:.05);
   if(understory>(gen>=4?(t==='forest'?.65:.682):(t==='forest'?.72:.80))-.12*(stand-.5))node='bush';
  }
  // Fill more of the edges of existing forest groves, not grassland,
  // roads, or tiles already carrying an understory plant.
  if(!node&&rich&&t==='forest'&&stand>(gen>=4?.620:.695)-.26*(canopy-.5))node='tree';
 }
 return node;
}
export function baseNode(seed,x,y,gen=1,rich=false){
 if(typeof seed==='object'){
  rich=seed.resourceRich===1;
  const a=atlasHere(seed,x,y);
  if(a)return atlasDepth(a,x,y)<ATLAS_COAST?null:baseNode(a.seed,x-a.dx,y-a.dy,a.gen,rich);
  gen=seed.settlementGen;seed=seed.seed;
 }
 if(!(gen>=3))return resourceBaseNode(seed,x,y,gen,rich);
 // The distribution is immutable. A bounded cache avoids rerunning regional
 // site lookup and terrain noise for the same tiles on each worker query.
 const key=seed+'/'+gen+'/'+Number(rich)+'/'+cellKey(x,y),found=resourcePatchCache.get(key);
 if(found!==undefined)return found;
 const node=resourceBaseNode(seed,x,y,gen,rich);
 if(resourcePatchCache.size>=49152){let i=0;for(const k of resourcePatchCache.keys()){resourcePatchCache.delete(k);if(++i>=4096)break;}}
 resourcePatchCache.set(key,node);return node;
}
function resourceBaseNode(seed,x,y,gen,rich){
 const a=gen>=8?resourceHexAnchor(seed,x,y):null,xp=a?.x??x+.5,yp=a?.y??y+.5;
 const t=a?terrain(seed,xp,yp,gen):terrain(seed,x,y,gen),[cx,cy]=chunkAt(x,y),q=sitesFor(seed,cx,cy,gen),r=a?hash(seed,a.q,a.r,15):hash(seed,x,y,15);
 if(q&&distance(q,{x:xp,y:yp})<4||a&&(waterTile(t)||waterTile(terrain(seed,x,y,gen))))return null;
 if(x>=-2&&x<=2&&y>=-2&&y<=2)return null;
 const origin=x>=-6&&x<=7&&y>=-6&&y<=7, key=cellKey(x,y);
 if(origin){
  if(['3,1','4,-1','-4,1','-5,2','-3,-3','3,-4'].includes(key))return 'tree';
  if(['-3,1','4,2','-3,4','3,3','-2,-5'].includes(key))return 'bush';
  if(key==='2,4'||key==='2,5')return 'spring';
  if(['4,3','4,4','3,4','-5,-3'].includes(key))return 'stone';
  if(Math.abs(x)<=4&&Math.abs(y)<=4)return null;
 }
 if(gen>=3)return resourcePatch(seed,x,y,t,r,gen,rich,a);
 if(t==='forest'&&r<.26||t==='grass'&&r<.071)return 'tree';
 if((t==='forest'||t==='grass')&&r>.89)return 'bush';
 if((t==='hill'||t==='sand'||t==='grass')&&r>.83&&r<.865)return 'stone';
 if((t==='hill'||t==='forest')&&r>.997)return 'spring';
 return null;
}
function resourceNaturalPoint(s,x,y){
 const source=plateSource(s,x,y);
 return !source?[x,y]:Number.isFinite(source[0])?source:null;
}
// Persist relative offsets, not world coordinates, so a felling, regrowth,
// plate shift, save reload, or atlas import cannot pick a different root.
export function resourcePositionAt(s,x,y,saved=s.nodes?.[cellKey(x,y)],point=null){
 const moving=s.wildwoodVersion===1;
 if(!moving&&(s.settlementGen??1)<8&&!s.atlas?.length)return {x:x+.5,y:y+.5};
 point??=saved?[x,y]:resourceNaturalPoint(s,x,y);
 const [u,v]=point??[x,y],a=atlasHere(s,u,v),gen=(a?.gen??s.settlementGen)??1;
 const stamped=Number.isFinite(saved?.offsetU+saved?.offsetV)&&saved.offsetU>=0&&saved.offsetU<1&&saved.offsetV>=0&&saved.offsetV<1;
 if(!stamped&&!moving&&gen<8)return {x:x+.5,y:y+.5};
 const lx=u-(a?.dx??0),ly=v-(a?.dy??0),seed=a?.seed??s.seed;
 let offsetU,offsetV;
 if(stamped){({offsetU,offsetV}=saved);}
 else if(moving){({offsetU,offsetV}=continuousResourceRoot(hash(seed,lx,ly,104389),hash(seed,lx,ly,104399)));}
 else{const anchor=resourceHexAnchor(seed,lx,ly);offsetU=anchor.x-lx;offsetV=anchor.y-ly;}
 return {x:x+offsetU,y:y+offsetV,offsetU,offsetV};
}
export function resourceRootStamp(q){
 return Number.isFinite(q?.offsetU+q?.offsetV)?{offsetU:q.offsetU,offsetV:q.offsetV}:{};
}
export function enableWildwoodResources(s){
 if(s.wildwoodVersion===1)return false;
 s.wildwoodVersion=1;s.mapRevision=(s.mapRevision??0)+1;
 return true;
}

// Lazy natural nodes are identified by the original atlas/plate cell. Edits
// stamp their value onto the sparse node record, including across map moves.
const seededResourceDesign=(loc,nonce=0)=>resourceDesignFromRoll(hash(loc.seed,loc.x,loc.y,72341+nonce));
export function plantedResourceDesign(s,x,y){
 return seededResourceDesign(realmLocalCoordinates(s,x,y),Math.round(s.time*71));
}
export function resourceRegrowthDesign(s,x,y,design){
 const here=realmLocalCoordinates(s,x,y);
 return {design,nextDesign:nextResourceDesign(design,hash(here.seed,here.x,here.y,84173+Math.round(s.time*71)))};
}
function designForResource(here,saved,regrown=false){
 const original=validResourceDesign(saved?.design)?saved.design:seededResourceDesign(here);
 if(!regrown)return original;
 if(validResourceDesign(saved?.nextDesign))return saved.nextDesign;
 // Legacy mature stumps predate design IDs. Choose once from their former
 // lifecycle timestamp, not from current time, so cache/view order cannot reroll.
 return nextResourceDesign(original,hash(here.seed,here.x,here.y,45167+Math.round((saved?.fellAt??saved?.growthStart??saved?.ready??0)*71)));
}
function sealResourceDesignForTransfer(s,key,n){
 if(!n||!timberKind(n.kind)&&!['bush','bushDormant','stone','spring','grass'].includes(n.kind)&&!n.grassReroot)return;
 const [x,y]=key.split(',').map(Number),here=realmLocalCoordinates(s,x,y);
 if(!validResourceDesign(n.design))n.design=designForResource(here,n);
 if(!validResourceDesign(n.nextDesign)&&(n.kind==='stump'&&n.regrows||n.kind==='bushDormant'||n.grassReroot))
  n.nextDesign=designForResource(here,n,true);
}
function grassReturning(s,q){
 return q?.kind==='clear'&&q.grassReroot===true&&Number.isFinite(q.growthStart)&&Number.isFinite(q.growthEnd)&&
  realmCalendarTime(s)>=q.growthStart+(q.growthEnd-q.growthStart)*.42;
}
const resourceRenewable=kind=>kind==='tree'||kind==='bush';
const richerNodeCapacity=(old,here)=>Math.ceil(old*(2.1+hash(here.seed,here.x,here.y,563)*1.5));
const richerStartingStock=(cap,here)=>Math.max(1,Math.min(cap-1,Math.ceil(cap*(.52+hash(here.seed,here.x,here.y,564)*.45))));
function migrateResourceRecord(s,k,n){
 if(!['tree','bush','sapling','stump','stone'].includes(n.kind))return n;
 const [x,y]=k.split(',').map(Number);
 if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y))return n;
 const stock=resourceNodeAt(s,x,y,{raw:true}),here=realmLocalCoordinates(s,x,y);
 if(!stock)return n;
 // Keep effective stock and the existing ripening deadline. Stumps and
 // saplings retain their own maturity clocks rather than receiving stock.
 const out={...n,...resourceRootStamp(stock),design:stock.design,cap:richerNodeCapacity(stock.treeCap??stock.cap,here)};
 if(s.wildwoodVersion===1&&stock.kind==='stump'){out.treeCap=out.cap;out.cap=STUMP_MATERIAL;}
 if(stock.kind==='stump'||stock.kind==='sapling')return out;
 if(n.kind==='stump'){out.kind='tree';delete out.regrows;delete out.fellAt;delete out.fallX;delete out.fallY;}
 out.amount=stock.amount;
 if(resourceRenewable(stock.kind)){
  out.growAt=stock.growAt;out.growEvery=stock.growEvery;
  if(stock.kind==='bush')out.fiberReserve=stock.fiberReserve;
 }
 return out;
}
export function enableBountifulResources(s){
 if(s.settlementGen<3||s.resourceRich===1)return false;
 for(const [k,n] of Object.entries(s.nodes??{}))s.nodes[k]=migrateResourceRecord(s,k,n);
 s.resourceRichSince=s.time;s.resourceRich=1;s.mapRevision=(s.mapRevision??0)+1;return true;
}
const resourceMature=(s,n)=>n?.kind==='stump'&&n.regrows===true&&Number.isFinite(n.ready)&&n.ready<=s.time;
function resourceCycleKind(s,node){
 if(grassReturning(s,node))return 'grass';
 if(node.kind==='bushDormant')return browserBushGrowth(s,node)>=.25?'bush':'clear';
 return resourceMature(s,node)?'tree':node.kind;
}
function browserBushGrowth(s,node){
 return Math.max(0,Math.min(1,(realmCalendarTime(s)-node.growthStart)/(node.growthEnd-node.growthStart)||0));
}
const bushStock=(stock,reserve=null)=>{
 const fiberReserve=reserve??Math.max(1,Math.floor(stock.amount*.4));
 const fiber=Math.min(stock.amount,fiberReserve);
 return {...stock,fiberReserve,fiber,food:stock.amount-fiber};
};
// Grass occupies naturally empty ground, without replacing forage, trees
// or ore. Uncut clumps are generated from the realm seed, not stored.
function meadowGrassAt(s,x,y,point){
 if(!(s.settlementGen>=3)||!point||Math.abs(x)<=2&&Math.abs(y)<=2)return false;
 const here=realmLocalCoordinates(s,...point),area=atlasHere(s,...point),gen=(area?area.gen:s.settlementGen)??1;
 const a=gen>=8?resourceHexAnchor(here.seed,here.x,here.y):null;
 const r=a?hash(here.seed,a.q,a.r,6152):hash(here.seed,here.x,here.y,6152);
 if(gen>=7){
  const t=a?terrain(here.seed,a.x,a.y,gen):terrain(s,x,y);if(!['grass','forest','hill'].includes(t))return false;
  const px=a?.x??here.x+.5,py=a?.y??here.y+.5;
  const c=realmStrataClimate(here.seed,px,py,null,gen);
  const density=strataResourceMaps(here.seed,px,py).meadow;
  return c.temperature>.23&&c.humidity>.3&&density>(t==='grass'?.07:.235)+(r-.5)*.08;
 }
 if(r>=.16)return false;
 const t=terrain(s,x,y);
 return t==='grass'||(t==='forest'||t==='hill')&&r<.055;
}
export const GRASS_FLOOD_TIME=DAY/6;
const meadowPosition=resourcePositionAt;
function grassWetAt(s,x,y){
 const key=cellKey(x,y);
 return looseWaterAt(s,x,y)>0||(s.waterFeeds?.[key]??0)>0||waterTile(terrain(s,x,y));
}
function grassRoadAt(s,x,y,pos=resourcePositionAt(s,x,y)){return !!(roadAt(s,x,y)||s.footpaths?.[cellKey(x,y)]||s.roadTypes?.[cellKey(x,y)]||workedRoadAt(s,pos.x,pos.y));}
function grassClearGround(s,x,y,pos){return !grassWetAt(s,x,y)&&!grassRoadAt(s,x,y,pos)&&!resourceSetback(s,x,y,pos);}
function grassFoundAt(s,x,y,point,saved){
 if(saved)return saved.kind==='grass'||saved.grassReroot===true||!!saved.meadowAnchor;
 return meadowGrassAt(s,x,y,point)&&!baseNode(s,...point);
}
export function syncGrassWater(s,x,y){
 if(!(s.settlementGen>=3))return;
 const key=cellKey(x,y),existing=s.grassFlood?.[key];
 if(Number.isFinite(existing)){
  if(!grassWetAt(s,x,y)){delete s.grassFlood[key];s.mapRevision=(s.mapRevision??0)+1;}
  return;
 }
 const saved=s.nodes?.[key],point=saved?[x,y]:resourceNaturalPoint(s,x,y);
 if(!grassFoundAt(s,x,y,point,saved)||!grassWetAt(s,x,y)||grassRoadAt(s,x,y)||
    resourceSetback(s,x,y,meadowPosition(s,x,y,saved,point)))return;
 (s.grassFlood??={})[key]=realmCalendarTime(s);
 s.mapRevision=(s.mapRevision??0)+1;
}
function grassStockAt(s,saved,cap){
 const now=realmCalendarTime(s),growth=saved?.growthEnd,start=saved?.growthStart??growth;
 if(!Number.isFinite(growth)||now>=growth)return cap;
 const age=Math.max(0,Math.min(1,(now-start)/(growth-start+1e-8))),prior=saved?.amount??cap;
 return Math.min(cap,prior+Math.floor((cap-prior)*age));
}
export function updateMeadowGrass(s){
 if(!(s.settlementGen>=3)||(s.grassCheckAt??0)>s.time)return;
 s.grassCheckAt=s.time+.85;
 // Convert only clumps that were fully depleted when this save resumed.
 // Partially harvested or already recovered clumps keep their stock.
 if(s.grassClearVersion!==1){
  s.grassClearVersion=1;
  let cleared=false;
  for(const [key,n] of Object.entries(s.nodes??{})){
   if(n.kind!=='grass'||n.amount!==0||grassStockAt(s,n,n.cap??2)>0)continue;
   s.nodes[key]={kind:'clear',ready:0};
   if(s.grassFlood)delete s.grassFlood[key];
   cleared=true;
  }
  if(cleared)s.mapRevision=(s.mapRevision??0)+1;
 }
 // Reconcile sparse standing water after loading old saves, annexing
 // and shifting terrain. Active flow records dry/wet transitions directly.
 if((s.grassSurveyAt??0)<=s.time){
  s.grassSurveyAt=s.time+10;
  for(const bank of [s.voxelWater,s.waterFeeds])for(const key in bank){
   if(!(bank[key]>0)||Number.isFinite(s.grassFlood?.[key]))continue;
   const [x,y]=key.split(',').map(Number);syncGrassWater(s,x,y);
  }
 }
 if(s.fineWaterVersion===1)reconcileFineWaterGrass(s);
 const now=realmCalendarTime(s);let changed=false;
 for(const key in s.grassFlood){
  const [x,y]=key.split(',').map(Number),saved=s.nodes?.[key];
  if(!grassWetAt(s,x,y)||grassRoadAt(s,x,y)||saved&&saved.kind!=='grass'&&!saved.grassReroot&&!saved.meadowAnchor){
   delete s.grassFlood[key];changed=true;continue;
  }
  if(now-s.grassFlood[key]+1e-8<GRASS_FLOOD_TIME)continue;
  // A long flood kills the roots, including already-clipped grass.
  (s.nodes??={})[key]={kind:'clear',ready:0};
  delete s.grassFlood[key];changed=true;
 }
 if(changed)s.mapRevision=(s.mapRevision??0)+1;
}
// The base geology and seed choose persistent loose-rock clusters on the
// lower shoulders, not on the peaks. Assess the untouched local coordinates
// so surveying, loading chunks, and annex offsets cannot reroll the deposit.
const foothillDirections=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
const foothillPristine={drift:0,faults:[]},foothillFaults={grid:new Map()};
const foothillChunks=new Map();
function foothillSample(seed,x,y,gen,layer,read){
 const cx=Math.floor(x/SIDE),cy=Math.floor(y/SIDE),key=seed+'/'+gen+'/'+layer+'/'+cx+'/'+cy;
 let cells=foothillChunks.get(key);
 if(!cells){
  if(foothillChunks.size>=256)foothillChunks.delete(foothillChunks.keys().next().value);
  foothillChunks.set(key,cells=new Array(SIDE*SIDE));
 }
 const i=(y-cy*SIDE)*SIDE+x-cx*SIDE;
 return cells[i]??(cells[i]=read());
}
const foothillGround=(kind)=>kind==='hill'||kind==='grass'||kind==='forest';
function foothillRelief(seed,x,y,gen,plates,basins){
 const z=elevation(seed,x+.5,y+.5,gen,basins);
 if(!plates||z<=.29||x*x+y*y<68**2)return z;
 return foothillSample(seed,x,y,gen,'relief-'+Number(basins===1),()=>{
  const u=x+.5,v=y+.5,inland=terrainFade((Math.hypot(u,v)-68)/62);
  return z+plateOffset(foothillPristine,seed,u,v,u,v,foothillFaults,z,inland,gen)[2];
 });
}
function seededFoothill(seed,x,y,gen,plates,basins){
 if(gen<3||x*x+y*y<66**2||hash(seed,x,y,9412)<.52||
    hash(seed,Math.floor(x/4),Math.floor(y/4),9411)<.33)return false;
 return foothillSample(seed,x,y,gen,'stone-'+Number(plates)+'-'+Number(basins===1),()=>{
  if(!foothillGround(terrain(seed,x,y,gen)))return false;
  const site=sitesFor(seed,...chunkAt(x,y),gen);
  if(site&&distance(site,{x:x+.5,y:y+.5})<4)return false;
  const height=foothillRelief(seed,x,y,gen,plates,basins);
  if(height<.32||height>2.65)return false;
  // Nearby tiles share the same coarse probe lattice. Local grade
  // and the exact height difference still gate each individual deposit.
  const cx=Math.floor(x/4)*4+2,cy=Math.floor(y/4)*4+2;
  for(const r of [4,8,12])for(const [dx,dy] of foothillDirections){
   const u=cx+dx*r,v=cy+dy*r,kind=terrain(seed,u,v,gen);
   if(waterTile(kind)||kind==='sand')continue;
   const above=foothillRelief(seed,u,v,gen,plates,basins);
   if(above-height>=.60&&(kind==='peak'||above>=3.18))return true;
  }
  return false;
 });
}
function foothillStoneAt(s,x,y,point){
 if(s.settlementGen<3||!Number.isInteger(x)||!Number.isInteger(y)||x*x+y*y<66**2&&!s.atlas?.length)return false;
 const a=atlasHere(s,point[0],point[1]);
 if(a&&atlasDepth(a,point[0],point[1])<ATLAS_COAST+2)return false;
 const here=realmLocalCoordinates(s,...point),gen=(a?a.gen:s.settlementGen)??1,basins=(a?a.basinRelief:s.basinRelief)??0;
 if(!seededFoothill(here.seed,here.x,here.y,gen,!!geologyAt(s,x+.5,y+.5),basins))return false;
 const key=cellKey(x,y),centre=s.wildwoodVersion===1?resourcePositionAt(s,x,y,null,point):{x:x+.5,y:y+.5};
 // New deposits never replace a road, structure, open foundation, worked
 // earth, or previously depleted resource. Claims themselves aren't moved.
 if(!foothillGround(terrain(s,x,y))||wetPlacementTile(s,x,y)||s.tileEarth?.[key]||s.terrainGrade?.[key]||
    s.roadLines?.[key]||s.walls?.[key]||s.footpaths?.[key]||roadAt(s,x,y)||resourceSetback(s,x,y)||
    wallBlocks(s,centre.x,centre.y)||Object.values(s.construction??{}).some(q=>
     Number.isFinite(q?.radius)&&distance(q,centre)<q.radius+.85))return false;
 const z=groundHeight(s,centre.x,centre.y);
 if(z<.26||z>2.85)return false;
 // Leave a reachable ledge on the downhill side instead of placing blobs
 // halfway up a sheer cliff. Avoid building doors and tree trunks as stands.
 return foothillDirections.some(([dx,dy])=>{
  const u=x+dx,v=y+dy,p={x:u+.5,y:v+.5};
  if(!sameRealmLand(s,centre,p)||!foothillGround(terrain(s,u,v))||wetPlacementTile(s,u,v))return false;
  const step=groundHeight(s,p.x,p.y)-z;
  const saved=s.nodes?.[cellKey(u,v)];
  if(step>.10||step<-.32||(saved?saved.kind==='tree':baseNode(s,u,v)==='tree')||
     resourceSetback(s,u,v)||wallBlocks(s,(centre.x+p.x)/2,(centre.y+p.y)/2))return false;
  // From one tile center to its neighbor the relief diamonds meet at
  // a single corner (diagonal) or the midpoint of a shared edge. This
  // exact two-segment grade check avoids invoking the full bridge-aware
  // path walker for every procedural resource query.
  if(!s.retribution)return true;
  const a=x+Number(dx>0),b=y+Number(dy>0),edge=groundCornerHeight(s,a,b);
  const middle=dx&&dy?edge:(edge+groundCornerHeight(s,a+Number(!dx),b+Number(!dy)))*.5;
  const limit=.255*Math.hypot(dx,dy);
  return Math.abs(middle-z)<=limit&&Math.abs(middle-z-step)<=limit;
 });
}
function karstBareFloor(s,x,y){
 if(!s.fineEarth)return false;
 const middle=s.fineEarth[hexKey(...terrainHex(x+.5,y+.5))];if(!middle?.karstPart)return false;
 const p=resourcePositionAt(s,x,y),row=s.fineEarth[hexKey(...terrainHex(p.x,p.y))];
 return row?.karstPart&&row.karstPart!=='gallery'&&(row.n??0)<-4;
}
function wildResourceBase(s,x,y,point){
 if(karstBareFloor(s,x,y))return null;
 let base=baseNode(s,...point);
 if(s.wildwoodVersion===1&&s.settlementGen>=3&&Math.max(Math.abs(point[0]),Math.abs(point[1]))>7&&(base==='tree'||!base)){
  const here=realmLocalCoordinates(s,...point),pick=hash(here.seed,here.x,here.y,105133),scatter=hash(here.seed,here.x,here.y,105143);
  if(base==='tree'?pick<.105:scatter>.991){
   const at=resourcePositionAt(s,x,y,null,point),gen=(atlasHere(s,...point)?.gen??s.settlementGen)??1;
   const t=terrain(here.seed,here.x+at.offsetU,here.y+at.offsetV,gen);
   if(t==='forest'||(t==='grass'||t==='hill')&&base==='tree')base=woodlandSuccession(base,true,pick,scatter);
  }
 }
 return base;
}
function wildResourceKind(s,x,y,point){
 if(karstBareFloor(s,x,y))return hash(s.seed,x,y,8867)<.018?'stone':null;
 return wildResourceBase(s,x,y,point)??(meadowGrassAt(s,x,y,point)?'grass':foothillStoneAt(s,x,y,point)?'foothill-stone':null);
}
export function resourceAt(s,x,y){
 const changed=s.nodes?.[cellKey(x,y)];
 if(changed){
  const kind=resourceCycleKind(s,changed);
  return kind==='clear'&&s.meadowClusters===1&&changed.meadowAnchor&&grassCompanionAt(s,x,y,changed)?'grass':kind;
 }
 const source=plateSource(s,x,y);
 const point=source?(Number.isFinite(source[0])?source:null):[x,y];
 const native=point&&wildResourceKind(s,x,y,point);
 return native==='foothill-stone'?'stone':native||null;
}
// Effective stock is evaluated from its saved clock; fog, render watches and
// travel do not advance it, and unharvested terrain takes no save space.
const resourceClimateCache=new WeakMap();
export function resourceGrowthInterval(s,kind){
 let q=resourceClimateCache.get(s);
 if(!q||q.time!==s.time||q.options!==s.options||q.anchor!==s.seasonAnchor){
  q={time:s.time,options:s.options,anchor:s.seasonAnchor,
   speed:realmOption(s,'resourceRegrow')*realmPlantWeather(s).regrow};
  resourceClimateCache.set(s,q);
 }
 return (kind==='tree'?48:32)/Math.max(.025,q.speed);
}
// Put a second real, independently harvestable clump across the parent cell
// rather than bunching both roots inside one fine hex. Keep the original
// harvest IDs and saved offsets; untouched roots remain procedural.
function grassAxes(here,slot){
 return [.74+.54*hash(here.seed,here.x,here.y,11051+slot*31),
  .72+.58*hash(here.seed,here.y,here.x,11053+slot*31),
  .64+.82*hash(here.seed,here.x+Math.imul(here.y,37),here.y+Math.imul(here.x,11),11059+slot*31)];
}
function grassClump(s,position,here,saved,slot){
 const cap=saved?.cap??(2+Math.floor(hash(here.seed,here.x,here.y,6153+slot*7)*3));
 const amount=grassStockAt(s,saved,cap);
 if(s.meadowClusters===1&&amount<1)return null;
 const health=soilHealthAt(s,position.x,position.y);
 const design=slot?(saved?.grassReroot? saved.nextDesign??saved.design:saved?.design)??seededResourceDesign(here,37):
  designForResource(here,saved,!!saved?.grassReroot);
 return {...position,kind:'grass',cap,amount,health,form:(.54+.46*amount/cap)*(.48+.52*health),design,
  ...(s.meadowClusters===1?{grassSlot:slot,axes:saved?.axes??grassAxes(here,slot)}:{})};
}
function grassCompanionAt(s,x,y,saved,point=null,primary=null){
 if(s.meadowClusters!==1||saved?.meadowCluster===false)return null;
 const override=saved?.grassCompanion;
 if(override?.kind==='clear'&&!grassReturning(s,override))return null;
 point??=resourceNaturalPoint(s,x,y);
 if(!point)return null;
 if(!override&&!saved?.meadowAnchor&&!(primary&&!saved)){
  if((!primary&&saved?.kind!=='grass'&&!saved?.grassReroot)||
     !meadowGrassAt(s,x,y,point)||wildResourceBase(s,x,y,point))return null;
 }
 const here=realmLocalCoordinates(s,...point);
 const anchor=saved?.meadowAnchor??resourceRootStamp(primary??resourcePositionAt(s,x,y,saved??null,point));
 const root=resourcePositionAt(s,x,y,anchor,point);
 let position=override&&Number.isFinite(override.offsetU+override.offsetV)?resourcePositionAt(s,x,y,override,point):null;
 if(!position){
  // Select the opposite half of the same parent cell on both axes, with
  // independent seeded jitter so meadows do not form a repeated grid.
  // This is a single bounded sample, with no extra grass or render passes.
  const u=.12+.22*hash(here.seed,here.x,here.y,11049);
  const v=.12+.22*hash(here.seed,here.x,here.y,11047);
  const offsetU=root.x-x<.5?1-u:u,offsetV=root.y-y<.5?1-v:v;
  position={x:x+offsetU,y:y+offsetV,offsetU,offsetV};
 }
 return grassClearGround(s,x,y,position)?grassClump(s,position,here,override,1):null;
}
export function recordGrassClump(s,x,y,node,record){
 const key=cellKey(x,y),prior=s.nodes?.[key];
 if(s.meadowClusters!==1){s.nodes[key]=record;return;}
 record={...record,...(node.axes?{axes:node.axes}:{})};
 if(node.grassSlot===1){
  // An edit to the second clump must not consume or pin the first clump's
  // growth. For a pristine root, snapshot its unmodified full stock.
  const first=prior??resourceNodeAt(s,x,y,{grassSlot:0});
  if(!first)return;
  const base=prior??{kind:'grass',amount:first.amount,cap:first.cap,design:first.design,axes:first.axes,...resourceRootStamp(first)};
  s.nodes[key]={...base,meadowAnchor:base.meadowAnchor??resourceRootStamp(base),grassCompanion:record};
 }else{
  const other=grassCompanionAt(s,x,y,prior,null,node);
  if(other||prior?.meadowAnchor||prior?.grassCompanion){
   record.meadowAnchor=prior?.meadowAnchor??resourceRootStamp(node);
   if(prior?.grassCompanion)record.grassCompanion=prior.grassCompanion;
  }
  if(prior?.meadowCluster===false)record.meadowCluster=false;
  s.nodes[key]=record;
 }
}
export const resourceInstanceId=(x,y,node)=>cellKey(x,y)+(node?.woodland?'~w':node?.grassSlot===1?'~g':'');
export function resourceForInstance(s,id){
 const m=/^(-?[0-9]+),(-?[0-9]+)(~g|~w)?$/.exec(id);
 return m?(m[3]==='~w'?woodlandResourceAt(s,+m[1],+m[2]):resourceNodeAt(s,+m[1],+m[2],{grassSlot:m[3]?1:0})):null;
}
// The very same seed-derived roots drive drawing, inspection and harvesting.
export const WOODLAND_RESOURCES=Object.freeze({
 meadow:{label:'Meadow grass',item:'fiber',cap:3},mat:{label:'Spreading grass',item:'fiber',cap:3},
 fountain:{label:'Tall grass',item:'fiber',cap:3},fern:{label:'Forest fern',item:'fernFrond',cap:2},
 rosette:{label:'Wild greens',item:'wildGreens',cap:3},sorrel:{label:'Wood sorrel',item:'woodSorrel',cap:3},
 moss:{label:'Moss bed',item:'moss',cap:2},flowers:{label:'Woodland flowers',item:'wildflower',cap:2},
 mushrooms:{label:'Edible forest mushrooms',item:'forestMushroom',cap:2},leaves:{label:'Fallen leaves',item:'leafLitter',cap:3},
 sedge:{label:'Sedge',item:'sedgeReed',cap:3}
});
const woodlandClamp=n=>Math.max(0,Math.min(1,n)),woodlandMix=(a,b,t)=>a+(b-a)*t;
function woodlandField(seed,x,y,k){
 const span=4,u=x/span,v=y/span,i=Math.floor(u),j=Math.floor(v);
 const f=t=>t*t*(3-2*t),a=f(u-i),b=f(v-j);
 return woodlandMix(woodlandMix(hash(seed,i,j,k),hash(seed,i+1,j,k),a),woodlandMix(hash(seed,i,j+1,k),hash(seed,i+1,j+1,k),a),b);
}
export function woodlandCoverAt(s,x,y,kind,tier,nodes,climate={}){
 if(karstBareFloor(s,x,y))return null;
 if(kind!=='forest'||tier||s.settlementGen<3||woodlandClamp(climate.snowCover??0)>.74)return null;
 const key=cellKey(x,y);
 if(s.nodes?.[key]&&s.nodes[key].kind!=='tree'||s.grassFlood?.[key]||s.tileEarth?.[key]||s.voxelStrata?.[key]||s.terrainGrade?.[key]||s.footpaths?.[key]||s.roadTypes?.[key]||s.waterFeeds?.[key])return null;
 if(nodes.some(n=>n.kind!=='tree'))return null;
 const seed=s.seed,field=woodlandField(seed,x,y,126431),pick=hash(seed,x,y,126433);
 if(pick>.36+.51*field)return null;
 const roll=hash(seed,x,y,126437),patch=woodlandField(seed,x,y,126439);
 // Same form in nearby cells, broken by individual variations, with rare
 // flowers/mushrooms among the more common grass, moss and leaf litter.
 const species=woodlandClamp(.68*roll+.32*patch);
 let name=species<.18?'mat':species<.32?'fern':species<.43?'rosette':species<.56?'moss':species<.68?'sorrel':species<.77?'leaves':species<.85?'meadow':species<.91?'mushrooms':species<.96?'sedge':'flowers';
 if(name==='flowers'&&(climate.index===3||climate.index===2))return null;
 if(name==='meadow'&&[[0,1],[1,0],[0,-1],[-1,0]].some(([dx,dy])=>waterTile(terrain(s,x+dx,y+dy))))name='sedge';
 const variation=hash(seed,x,y,126443),scale=.68+.38*hash(seed,x,y,126449);
 let rx=x+.18+.64*hash(seed,x,y,126451),ry=y+.18+.64*hash(seed,x,y,126457);
 // A standing trunk remains the exact authoritative root. Move the purely
 // decorative companion away from it, not the tree itself.
 if(nodes.length){
  const n=nodes[0],nx=n.x??x+.5,ny=n.y??y+.5;
  if(Math.hypot(rx-nx,ry-ny)<.34){
   rx=x+(nx>x+.5?.15:.85);ry=y+(ny>y+.5?.15:.85);
  }
  if(Math.hypot(rx-nx,ry-ny)<.25)return null;
 }
 const [q,r]=terrainHex(rx,ry);
 if(s.fineEarth?.[hexKey(q,r)]||workedRoadAt(s,rx,ry)||looseWaterAt(s,x,y)>0||soilHealthAt(s,rx,ry)<.4)return null;
 if(resourceSetback(s,x,y,{x:rx,y:ry}))return null;
 if(!s.directed)for(const b of nearbyBuildings(s,rx,ry)){
  if(b.hp>0&&(b.x-rx)**2+(b.y-ry)**2<((b.radius??1)*1.1+.85)**2)return null;
 }
 for(const w of nearbyFortWalls(s,rx,ry))if(fortSegmentGap(w,rx,ry)<FORT_WIDTH*.5+.24)return null;
 const def=WOODLAND_RESOURCES[name],cap=def.cap,held=s.woodlandNodes?.[key],amount=held&&held.ready>s.time?Math.min(cap,Math.max(0,held.amount)):cap;
 if(amount<1)return null;
 return {name,kind:'woodland',woodland:true,label:def.label,item:def.item,cap,amount,x:rx,y:ry,scale:scale*(.67+.33*amount/cap),variation};
}

export function woodlandResourceAt(s,x,y,climate=realmClimate(s)){
 if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y)||Math.abs(x)>1e8||Math.abs(y)>1e8||terrain(s,x,y)!=='forest')return null;
 return woodlandCoverAt(s,x,y,'forest',roadTier(s,x,y),resourceNodesAt(s,x,y),climate);
}
export function takeWoodlandResource(s,x,y,node){
 if(!node||node.kind!=='woodland'||node.amount<1)return false;
 const ready=s.time+DAY*2/Math.max(.025,realmOption(s,'resourceRegrow'));
 (s.woodlandNodes??={})[cellKey(x,y)]={amount:node.amount-1,ready};
 s.woodlandRegrowAt=Math.min(s.woodlandRegrowAt??Infinity,ready);
 s.mapRevision=(s.mapRevision??0)+1;
 return true;
}
// Only actually harvested roots are stored; remove edits when they recover.
export function regrowWoodlandResources(s){
 if(!s.woodlandNodes||s.woodlandRegrowAt>s.time)return;
 let next=Infinity,changed=false;
 for(const [id,row] of Object.entries(s.woodlandNodes)){
  if(!Number.isFinite(row.ready)||row.ready<=s.time){delete s.woodlandNodes[id];changed=true;}
  else next=Math.min(next,row.ready);
 }
 if(Number.isFinite(next))s.woodlandRegrowAt=next;else delete s.woodlandRegrowAt;
 if(changed)s.mapRevision=(s.mapRevision??0)+1;
}

const NO_CELL_NODES=Object.freeze([]);
export function resourceNodesAt(s,x,y,paired=true){
 const first=resourceNodeAt(s,x,y,{grassSlot:0});
 if(!paired||s.meadowClusters!==1)return first?[first]:NO_CELL_NODES;
 if(first?.kind==='grass'||!first&&s.nodes?.[cellKey(x,y)]?.meadowAnchor){
  const other=grassCompanionAt(s,x,y,s.nodes?.[cellKey(x,y)],null,first);
  if(other)return first?[first,other]:[other];
 }
 return first?[first]:NO_CELL_NODES;
}
export function resourceNodeAt(s,x,y,{raw=false,grassSlot=null}={}){
 const saved=s.nodes?.[cellKey(x,y)];
 if(grassSlot===1){
  if(s.meadowClusters!==1)return null;
  const first=resourceNodeAt(s,x,y,{grassSlot:0});
  return first?.kind==='grass'||!first&&saved?.meadowAnchor?grassCompanionAt(s,x,y,saved,null,first):null;
 }
 const point=saved?[x,y]:resourceNaturalPoint(s,x,y);
 if(!point)return null;
 const native=saved?null:wildResourceKind(s,x,y,point),foothill=native==='foothill-stone';
 const kind=saved?resourceCycleKind(s,saved):foothill?'stone':native;
 if(!kind||kind==='clear')return grassSlot==null&&kind==='clear'&&saved?.meadowAnchor?grassCompanionAt(s,x,y,saved):null;
 const position=resourcePositionAt(s,x,y,saved,point),root=position.offsetU==null?{}:position;
 if(kind==='grass'){
  if(!grassClearGround(s,x,y,position))return null;
  const here=realmLocalCoordinates(s,...point);
  return grassClump(s,position,here,saved,0)??(grassSlot==null?grassCompanionAt(s,x,y,saved,point,{...position,kind}):null);
 }
 const health=soilHealthAt(s,position.x,position.y);

 if(!raw&&(resourceSetback(s,x,y,position)||(standingTimber(kind)||saved?.kind==='bushDormant')&&roadAt(s,x,y)))return null;
 const here=realmLocalCoordinates(s,...point),variety=hash(here.seed,here.x,here.y,459);
 const region=atlasHere(s,...point);
 const regrown=kind==='tree'&&saved?.kind==='stump'||saved?.kind==='bushDormant';
 const design=designForResource(here,saved,regrown);
 const next=kind==='stump'&&saved?.regrows?{nextDesign:designForResource(here,saved,true),fallenDesign:design}:{};

 const stoneOnly=kind==='stone'&&((region?region.gen:s.settlementGen)??1)>=7;
 const floraPoint=position.offsetU==null?point:[point[0]+position.offsetU,point[1]+position.offsetV];
 const species=floraFor(s,...floraPoint,kind,saved),plant=species?{species}:foothill||stoneOnly?{deposit:'stone'}:{};
 const heldCap=kind==='tree'&&saved?.kind==='stump'?saved.treeCap??saved.cap:saved?.cap;
 const stamped=Number.isSafeInteger(heldCap)&&heldCap>0;
 const legacyCap=stamped?heldCap:kind==='tree'?4+Math.floor(variety*5):
  kind==='bush'?3+Math.floor(variety*4):kind==='stone'?2+Math.floor(variety*9):
  kind==='deadTree'?7+Math.floor(variety*7):kind==='fallenTree'?4+Math.floor(variety*7):0;
 const rich=s.resourceRich===1,woodRoot=s.wildwoodVersion===1&&rootedTimber(kind);
 const cap=woodRoot?STUMP_MATERIAL:rich&&!stamped&&legacyCap>0?richerNodeCapacity(legacyCap,here):legacyCap;
 if(kind==='spring'&&rich)return {...saved,...root,kind,design,cap:waterCapacity(s,x,y),amount:waterAt(s,x,y),ready:0};
 if(!resourceRenewable(kind)){
  const harvestable=kind==='stone'||woodyDebris(kind)||woodRoot;
  const seedAmount=rich&&!saved&&kind==='stone'?richerStartingStock(cap,here):cap;
  const defaultAmount=harvestable&&!(saved?.ready>s.time&&!woodRoot)?seedAmount:0;
  const amount=Math.min(cap,Math.max(0,saved?.amount??defaultAmount));
  const span=saved?.ready-(saved?.fellAt??saved?.ready);
  const growth=kind==='stump'&&saved?.regrows&&span>0?climateClamp((s.time-saved.fellAt)/span):undefined;
  return {...saved,...root,...plant,...next,kind,design,cap,amount,...(growth===undefined?{}:{growth}),ready:saved?.ready??0};
 }
 if(saved?.kind==='bushDormant'){
  const age=browserBushGrowth(s,saved),fiberReserve=Math.min(cap,saved.fiberReserve??Math.max(1,Math.floor(cap*.4)));
  const amount=Math.floor(cap*age+1e-9),form=.52+age*.48;
  const stock={...root,...plant,kind,design,cap,amount,health,form:form*(.48+.52*health),ready:0,growAt:s.time+resourceGrowthInterval(s,kind),growEvery:resourceGrowthInterval(s,kind)};
  return amount>fiberReserve?bushStock(stock,fiberReserve):{...stock,amount:0,fiberReserve,fiber:0,food:0};
 }
 const grewFromStump=resourceMature(s,saved);
 const growEvery=grewFromStump?resourceGrowthInterval(s,kind):
  Number.isFinite(saved?.growEvery)&&saved.growEvery>0?saved.growEvery:resourceGrowthInterval(s,kind);
 const initial=grewFromStump?1:saved?.amount??(saved?cap:rich?richerStartingStock(cap,here):Math.ceil(cap*(.42+variety*.44)));
 const seedTime=rich&&!saved?(atlasHere(s,x,y)?.resourceRichSince??s.resourceRichSince??0):0;
 let amount=Math.max(0,Math.min(cap,initial)),growAt=grewFromStump?saved.ready+growEvery:
  Number.isFinite(saved?.growAt)?saved.growAt:seedTime+growEvery;
 const reserve=kind==='bush'&&Number.isSafeInteger(saved?.fiberReserve)&&saved.fiberReserve>0?
  Math.min(cap,saved.fiberReserve):null;
 const stock=(ready=0)=>kind==='bush'?bushStock({...root,...plant,kind,design,cap,amount,health,ready,growAt,growEvery},reserve):
  {...root,...plant,kind,design,cap,amount,health,ready,growAt,growEvery};
 if(saved?.ready>s.time&&!grewFromStump){amount=0;return stock(saved.ready);}
 // Once stripped of fruit, the stems remain available but cannot regrow fruit.
 // Reserve is fixed on the first pick, so the stage survives reload and annexes.
 if(reserve!==null&&amount<=reserve)return stock();
 if(health>=.45&&amount<cap&&s.time>=growAt){
  const rate=s.fineSoilVersion===1?.55+.6*health:1;
  const growth=Math.min(cap-amount,1+Math.floor((s.time-growAt)*rate/growEvery));
  amount+=growth;growAt+=growth*growEvery;
 }
 // Don't bank elapsed time while already full. The next harvest starts a
 // new interval, whereas taking from a partially filled node retains it.
 if(amount>=cap)growAt=s.time+growEvery;
 return stock();
}
export const RESOURCE_VERGE=[[0,0],[1,0],[0,1],[-1,0],[0,-1]];
// A simulation slice reuses a geometric index instead of scanning the entire
// world for each collision probe. Rendering/network snapshots remain plain data.
const buildingLookups=new WeakMap(),LOT_GRID=8;
export function beginBuildingQueries(s){buildingLookups.set(s,{bins:null});}
export function endBuildingQueries(s){buildingLookups.delete(s);}
export function resetBuildingQueries(s){const q=buildingLookups.get(s);if(q)q.bins=null;}
// Draw and projection are synchronous read batches, but may themselves be
// called while a simulated tick already owns the same state's spatial index.
export function withBuildingQueries(s,read){
 if(buildingLookups.has(s))return read();
 beginBuildingQueries(s);
 try{return read();}finally{endBuildingQueries(s);}
}
function indexLots(s,q){
 const bins=new Map();let order=0;
 for(const b of Object.values(s.buildings??{})){
  const span=b.radius*1.1+1,maxX=Math.floor((b.x+span)/LOT_GRID),maxY=Math.floor((b.y+span)/LOT_GRID),row={b,order:order++};
  for(let y=Math.floor((b.y-span)/LOT_GRID);y<=maxY;y++)for(let x=Math.floor((b.x-span)/LOT_GRID);x<=maxX;x++){
   const key=cellKey(x,y);let bucket=bins.get(key);
   if(!bucket)bins.set(key,bucket=[]);bucket.push(row);
  }
 }
 q.bins=bins;
}
const LOT_EMPTY=[];
export function nearbyBuildings(s,x,y,pad=0){
 const q=buildingLookups.get(s);if(!q)return Object.values(s.buildings??{});
 if(!q.bins)indexLots(s,q);
 const l=Math.floor((x-pad)/LOT_GRID),r=Math.floor((x+pad)/LOT_GRID),t=Math.floor((y-pad)/LOT_GRID),b=Math.floor((y+pad)/LOT_GRID);
 if(l===r&&t===b){
  const bucket=q.bins.get(cellKey(l,t));
  if(!bucket)return LOT_EMPTY;
  return bucket.lots??=bucket.map(row=>row.b);
 }
 const seen=new Set(),all=[];
 for(let j=t;j<=b;j++)for(let i=l;i<=r;i++)for(const row of q.bins.get(cellKey(i,j))??LOT_EMPTY){
  if(!seen.has(row)){seen.add(row);all.push(row);}
 }
 return all.sort((a,b)=>a.order-b.order).map(row=>row.b);
}
export function resourceSetback(s,x,y,pos=null){
 if(!s.directed||s.settlementGen<3)return false;
 for(const [dx,dy] of RESOURCE_VERGE)if(roadAt(s,x+dx,y+dy))return true;
 const at=pos??resourcePositionAt(s,x,y);
 for(const b of nearbyBuildings(s,at.x,at.y)){
  if(b.hp<=0)continue;
  const r=b.radius*(Number.isFinite(b.angle)?1.09:1)+.85;
  if((b.x-at.x)**2+(b.y-at.y)**2<r*r)return true;
 }
 return false;
}
// A blocked movement/sight sample can only care about standing trunks.
 // Reuse the exact tree succession and overrides, without generating
 // meadow grass, quarry slopes or a second copy of an already known root.
export function standingTreeCover(s,x,y,saved=s.nodes?.[cellKey(x,y)],root=null){
 const point=saved?[x,y]:resourceNaturalPoint(s,x,y);
 const kind=saved?(resourceCycleKind(s,saved)):point&&wildResourceBase(s,x,y,point);
 if(!standingTimber(kind))return false;
 const at=root??resourcePositionAt(s,x,y,saved,point);
 return !resourceSetback(s,x,y,at)&&!roadAt(s,x,y);
}
export function nodeAt(s,x,y){
 const kind=resourceAt(s,x,y);
 if(!kind||kind==='clear')return kind;
 if(kind==='grass')return (s.meadowClusters===1?resourceNodeAt(s,x,y):grassClearGround(s,x,y,meadowPosition(s,x,y)))?'grass':null;
 if(resourceSetback(s,x,y))return null;
 return (standingTimber(kind)||s.nodes?.[cellKey(x,y)]?.kind==='bushDormant')&&roadAt(s,x,y)?null:kind;
}
export function nearSites(seed,x,y,r=5,gen=1){
 if(typeof seed==='object'){
  const host=seed,[cx,cy]=chunkAt(x,y);
  const native=nearSites(host.seed,x,y,r,host.settlementGen),front=host.frontier?.sites??{};
  const out=native.filter(q=>!Object.hasOwn(front,q.id)&&!atlasHere(host,q.x,q.y));
  for(const q of Object.values(front))if(Math.abs(q.cx-cx)<=r&&Math.abs(q.cy-cy)<=r&&!atlasHere(host,q.x,q.y))out.push(q);
  for(const a of host.atlas??[]){
   if((cx+1+r)*SIDE<=a.l||(cx-r)*SIDE>=a.r||(cy+1+r)*SIDE<=a.t||(cy-r)*SIDE>=a.b)continue;
   for(const q of nearSites(a.seed,x-a.dx,y-a.dy,r,a.gen)){
    const converted=atlasSite(a,q);if(converted)out.push(converted);
   }
  }
  return out.sort((a,b)=>distance(a,{x,y})-distance(b,{x,y})||a.id.localeCompare(b.id));
 }
 const [cx,cy]=chunkAt(x,y),out=[];
 if(gen>=2){
  for(let j=regionFor(cy-r,gen);j<=regionFor(cy+r,gen);j++)
   for(let i=regionFor(cx-r,gen);i<=regionFor(cx+r,gen);i++)
    for(const q of regionSites(seed,i,j,gen))if(Math.abs(q.cx-cx)<=r&&Math.abs(q.cy-cy)<=r)out.push(q);
 }else for(let j=cy-r;j<=cy+r;j++)for(let i=cx-r;i<=cx+r;i++){const q=sitesFor(seed,i,j);if(q)out.push(q);}
 return out.sort((a,b)=>distance(a,{x,y})-distance(b,{x,y})||a.id.localeCompare(b.id));
}
export function costTile(seed,x,y){
 const t=terrain(seed,x,y);
 return {grass:1,forest:1.1,sand:1.12,hill:1.28,peak:1.85,river:1.65,ocean:2.7}[t];
}
const roadsCache=new Map(),segmentCache=new Map(),edgeCandidates=new Map(),roadTierCache=new WeakMap(),roadLinkCache=new WeakMap(),nativeBridgePlans=new WeakMap();
const isHub=p=>p.kind==='town'||p.kind==='city';
function connectedSettlements(seed,q){
 const id=seed+'/'+q.id;if(edgeCandidates.has(id))return edgeCandidates.get(id);
 const region=nearSites(seed,q.x,q.y,isHub(q)?4:2).filter(z=>z.id!==q.id);
 const peers=region.slice(0,2);
 if(isHub(q))for(const p of region.filter(isHub).slice(0,2))if(!peers.some(a=>a.id===p.id))peers.push(p);
 if(edgeCandidates.size>=1500)edgeCandidates.delete(edgeCandidates.keys().next().value);
 edgeCandidates.set(id,peers);return peers;
}
export function trail(a,b){
 let x=Math.floor(a.x),y=Math.floor(a.y),ex=Math.floor(b.x),ey=Math.floor(b.y);
 const dx=Math.abs(ex-x),dy=Math.abs(ey-y),sx=Math.sign(ex-x),sy=Math.sign(ey-y);
 let err=dx-dy;const path=[];
 for(let i=0;i<=dx+dy;i++){
  path.push({x,y});if(x===ex&&y===ey)break;
  const e=err*2;if(e> -dy){err-=dy;x+=sx;}if(e<dx){err+=dx;y+=sy;}
 }
 return path;
}
// Sample a continuous spline, then rasterize every short segment so tile and fog topology stay continuous.
export function curvingTrail(points){
 const out=[];
 for(let i=0;i+1<points.length;i++){
  const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
  const count=Math.max(4,Math.ceil(distance(b,c)*2.3));let prior=b;
  for(let j=1;j<=count;j++){
   const t=j/count,t2=t*t,t3=t2*t;
   const axis=(u,v,w,z)=>.5*((2*v)+(-u+w)*t+(2*u-5*v+4*w-z)*t2+(-u+3*v-3*w+z)*t3);
   const p={x:axis(a.x,b.x,c.x,d.x),y:axis(a.y,b.y,c.y,d.y)};
   for(const cell of trail(prior,p))if(out.at(-1)?.x!==cell.x||out.at(-1)?.y!==cell.y)out.push(cell);
   prior=p;
  }
 }
 return out.filter((cell,i)=>i===0||i+1>=out.length||out[i-1].x!==out[i+1].x||out[i-1].y!==out[i+1].y);
}
function regionalLandScreen(surface,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(!d)return true;
 for(const bow of [0,1,-1,2,-2]){
  let water=0,pass=true;
  const count=Math.ceil(d/18),swing=Math.min(245,d*.23)*bow*.6;
  for(let i=0;i<=count;i++){
   const t=i/count,shift=Math.sin(Math.PI*t)*swing;
   const k=surface(Math.floor(a.x+dx*t-dy/d*shift),Math.floor(a.y+dy*t+dx/d*shift));
   water=k==='ocean'?water+1:0;
   if(k==='peak'||water>1){pass=false;break;}
  }
  if(pass)return true;
 }
 return false;
}
// A corridor is tested tile-by-tile after cheap sparse screening. The
// fallback searches a bounded coarse grid and only accepts an adjacent,
// continuous traced road with no peaks or long open-sea bridges.
function surveyWideRoad(surface,start,end,limit=520,sea=8,outline=surface,step=null){
 const n=Math.hypot(end.x-start.x,end.y-start.y);
 if(n<.65||n>8500)return [];
 const a={x:Math.floor(start.x),y:Math.floor(start.y)},b={x:Math.floor(end.x),y:Math.floor(end.y)};
 const x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y)||1,take=(f,bow)=>({x:a.x+x*f-y/d*bow,y:a.y+y*f+x/d*bow});
 const check=(points,sample)=>{
  let wet=0,crossing=0;
  let prior=null;
  for(const t of points){
   const k=sample(t.x,t.y);
   wet=k==='ocean'?wet+1:0;crossing=waterTile(k)?crossing+1:0;
   if(k==='peak'||wet>sea||crossing>24||prior&&step&&!step(prior,t))return false;
   prior=t;
  }
  return true;
 };
 const bends=[0,Math.min(42,d*.05),Math.min(110,d*.16),Math.min(210,d*.24)];
 for(const offset of bends.flatMap(q=>q?[q,-q]:[0])){
  const mid1=take(.3,offset),mid2=take(.68,offset*.75);
  // For long corridors, test far-apart samples before rasterizing thousands
  // of cells. The full polyline is still validated at one-tile precision.
  if(n>180&&(!regionalLandScreen(outline,a,mid1)||!regionalLandScreen(outline,mid1,mid2)||!regionalLandScreen(outline,mid2,b)))continue;
  const path=offset?[...trail(a,mid1),...trail(mid1,mid2).slice(1),...trail(mid2,b).slice(1)]:trail(a,b);
  if((outline===surface||check(path,outline))&&check(path,surface))return path;
 }
 const stride=24,pad=320,minX=Math.min(a.x,b.x)-pad,maxX=Math.max(a.x,b.x)+pad,minY=Math.min(a.y,b.y)-pad,maxY=Math.max(a.y,b.y)+pad;
 const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),cost=new Map([[cellKey(a.x,a.y),0]]),queue=[{...a,g:0,f:dist(a,b),prev:null}];
 const directions=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
 const water=int=>surface(int.x,int.y)==='ocean';
 for(let i=0;i<limit&&queue.length;i++){
  // Insertion order breaks ties consistently; the frontier stays bounded.
  let best=0;for(let j=1;j<queue.length;j++)if(queue[j].f<queue[best].f)best=j;
  const q=queue.splice(best,1)[0];if(q.g!==cost.get(cellKey(q.x,q.y)))continue;
  if(dist(q,b)<stride*1.75&&check(trail(q,b),outline)){
   const legs=[b];for(let at=q;at;at=at.prev)legs.push(at);legs.reverse();
   const path=legs.flatMap((v,j)=>j?trail(legs[j-1],v).slice(1):[a]);
   // Ensure a bridge's longest section cannot accidentally straddle two legs.
   if((outline===surface||check(path,outline))&&check(path,surface))return path;
  }
  for(const [dx,dy] of directions){
   const p={x:q.x+dx*stride,y:q.y+dy*stride};
   if(p.x<minX||p.x>maxX||p.y<minY||p.y>maxY||water(p))continue;
   const k=cellKey(p.x,p.y),g=q.g+dist(q,p);
   if(g>=(cost.get(k)??Infinity)||!check(trail(q,p),outline))continue;
   cost.set(k,g);queue.push({...p,g,f:g+1.16*dist(p,b),prev:q});
  }
 }
 return [];
}
// Real diplomacy roads are surveyed against the current map. Construction
// must lay new dry tiles; the survey can use a bridge that's already built.
export function surveySettlementConnector(s,a,b,open,step=null){
 if(distance(a,b)>620||!sameRealmLand(s,a,b))return [];
 const surface=(x,y)=>open(x,y)?'grass':'peak';
 const path=surveyWideRoad(surface,a,b,180,0,surface,step);
 return path.length<=780?path:[];
}
function regionalLine(seed,a,b,gen=2){
 const key=gen+'/'+seed+'/'+[a.id,b.id].sort().join(';');
 if(regionalStrokeCache.has(key))return regionalStrokeCache.get(key);
 const [first,last]=[a,b].sort((i,j)=>i.id.localeCompare(j.id));
 const dx=last.x-first.x,dy=last.y-first.y,n=Math.hypot(dx,dy),side=(gen>=4?perlinField(seed,(first.x+last.x)/2,(first.y+last.y)/2,180,411):hash(seed,a.cx,b.cy,411))>.5?1:-1;
 const way=(f,h)=>({x:first.x+dx*f-dy/n*h,y:first.y+dy*f+dx/n*h});
 const surface=(x,y)=>terrain(seed,x,y,gen);
 const outline=gen>=7?(x,y)=>strataRegionalOutline(seed,x,y,gen):surface;
 let out=gen>=6?surveyWideRoad(surface,first,last,520,8,outline):[];
 const bow=gen>=3?Math.min(n*.045,36):8;
 for(const w of gen>=6?[]:[side*bow,-side*bow,0,19,-19,34,-34,47,-47,...(gen>=3?[64,-64,82,-82]:[])]){
  const mid1=way(.27,w),mid2=way(.66,w*.65);
  const line=gen>=3?curvingTrail([first,mid1,mid2,last]):[...trail(first,mid1),...trail(mid1,mid2).slice(1),...trail(mid2,last).slice(1)];
  let wet=0,longest=0;
  for(const p of line){wet=terrain(seed,p.x,p.y,gen)==='ocean'?wet+1:0;longest=Math.max(longest,wet);if(longest>(gen>=3?8:0))break;}
  if(longest<=(gen>=3?8:0)){out=line;break;}
 }
 if(regionalStrokeCache.size>=330)regionalStrokeCache.delete(regionalStrokeCache.keys().next().value);
 out=straightWaterCrossings(out,t=>waterTile(surface(t.x,t.y)));
 const chunks=new Map();
 for(let i=0;i<out.length;i++){
  const u=out[i],k=cellKey(...chunkAt(u.x,u.y));
  if(!chunks.has(k))chunks.set(k,[]);
  chunks.get(k).push({u,before:out[i-1],after:out[i+1]});
 }
 regionalStrokeCache.set(key,chunks);return chunks;
}
function regionalRoads(seed,cx,cy,gen=2){
 const id=gen+'/'+seed+'/'+cellKey(cx,cy);if(regionalRoadCache.has(id))return regionalRoadCache.get(id);
 const points=new Map(),tiers=new Map(),links=new Map(),bridges=new Map(),rx=regionFor(cx,gen),ry=regionFor(cy,gen);
 const padding=gen>=6?20:gen>=3?6:3;
 const seen=new Set();
 const add=(a,b,isHighway)=>{
  if(!a||!b||a.id===b.id||cx<Math.min(a.cx,b.cx)-padding||cx>Math.max(a.cx,b.cx)+padding||
      cy<Math.min(a.cy,b.cy)-padding||cy>Math.max(a.cy,b.cy)+padding)return;
  const trace=[a.id,b.id].sort().join('/');if(seen.has(trace))return;seen.add(trace);
  const line=regionalLine(seed,a,b,gen).get(cellKey(cx,cy))??[];
  for(const {u,before,after} of line){
   const id=cellKey(u.x,u.y);noteLinkBits(links,id,u,before,after);if(tiers.get(id)==='major')continue;
   if(u.bridges?.length)bridges.set(id,u.bridges.map(b=>({...b,kind:isHighway?'stone':'wood'})));
   tiers.set(id,isHighway?'major':'town');points.set(id,u.bridges?.some(b=>b.deck)?(isHighway?'stone':'wood'):waterTile(terrain(seed,u.x,u.y,gen))?(isHighway&&gen>=3&&terrain(seed,u.x,u.y,gen)==='river'?'stone':'wood'):isHighway?'stone':'dirt');
  }
 };
 for(let y=ry-2;y<=ry+2;y++)for(let x=rx-2;x<=rx+2;x++){
  const here=regionSites(seed,x,y,gen),hub=here.find(q=>q.role==='hub');
  if(hub){
   for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
    const peer=regionSites(seed,x+dx,y+dy,gen).find(q=>q.role==='hub');
    if(peer&&Math.hypot(peer.cx-hub.cx,peer.cy-hub.cy)<=(gen>=3?145*realmSettlementSpacing(gen):24))add(hub,peer,true);
   }
  }
  for(const q of here.filter(a=>a!==hub)){
   if(hub)add(q,hub,false);
   else{
    const peer=nearSites(seed,q.x,q.y,gen>=3?135*realmSettlementSpacing(gen):19,gen).find(a=>a.id!==q.id&&a.role==='hub');
    if(peer)add(q,peer,false);
   }
  }
 }
 if(regionalRoadCache.size>=550)regionalRoadCache.delete(regionalRoadCache.keys().next().value);
 regionalRoadCache.set(id,points);roadTierCache.set(points,tiers);roadLinkCache.set(points,links);nativeBridgePlans.set(points,bridges);return points;
}
const annexRoads=new WeakMap();
export function existingRoads(seed,cx,cy,gen=1){
 if(typeof seed==='object'){
  const a=atlasHere(seed,cx*SIDE,cy*SIDE);
  if(a){
   const memo=annexRoads.get(a)??new Map();annexRoads.set(a,memo);
   const key=cellKey(cx,cy);if(memo.has(key))return memo.get(key);
   const original=existingRoads(a.seed,cx-a.dx/SIDE,cy-a.dy/SIDE,a.gen),points=new Map(),tiers=new Map(),links=new Map(),bridges=new Map();
   for(const [id,kind] of original){
    const [ix,iy]=id.split(',').map(Number),x=ix+a.dx,y=iy+a.dy;
    if(atlasDepth(a,x,y)<ATLAS_COAST)continue;
    const k=cellKey(x,y);points.set(k,kind);tiers.set(k,roadTierCache.get(original)?.get(id));
    const plan=nativeBridgePlans.get(original)?.get(id);if(plan)bridges.set(k,plan);
    const bits=roadLinkCache.get(original)?.get(id)??0;
    links.set(k,bits&roadSteps.reduce((mask,[u,v],i)=>mask|(atlasDepth(a,x+u,y+v)>=ATLAS_COAST?1<<i:0),0));
   }
   if(memo.size>=120)memo.delete(memo.keys().next().value);
   memo.set(key,points);roadTierCache.set(points,tiers);roadLinkCache.set(points,links);nativeBridgePlans.set(points,bridges);
   return points;
  }
  gen=seed.settlementGen;seed=seed.seed;
 }
 if(gen>=2)return regionalRoads(seed,cx,cy,gen);
 const id=seed+'/'+cellKey(cx,cy);if(roadsCache.has(id))return roadsCache.get(id);
 const pts=new Map(),tiers=new Map(),links=new Map(),bridges=new Map(),seen=new Set();
 for(let j=cy-5;j<=cy+5;j++)for(let i=cx-5;i<=cx+5;i++){
  const q=sitesFor(seed,i,j);if(!q)continue;
  for(const p of connectedSettlements(seed,q)){
   const k=[q.id,p.id].sort().join(';');if(seen.has(k))continue;seen.add(k);
   const edge=seed+'/'+k;
   let line=segmentCache.get(edge);
   if(!line){
    const getLine=()=>[q,p].sort((a,b)=>a.id.localeCompare(b.id));
    const [begin,end]=getLine(),direct=trail(begin,end),dry=l=>l.every(z=>terrain(seed,z.x,z.y)!=='ocean');
    const dx=end.x-begin.x,dy=end.y-begin.y,d=Math.max(1,Math.hypot(dx,dy));
    const major=isHub(begin)&&isHub(end);
    const bend=(hash(seed,Math.floor(begin.x),Math.floor(end.y),312)>.5?1:-1)*Math.min(major?5:3,d*.16);
    const leg=(f,n)=>({x:begin.x+dx*f-dy/d*n,y:begin.y+dy*f+dx/d*n});
    const poly=(a,b)=>[...trail(begin,a),...trail(a,b).slice(1),...trail(b,end).slice(1)];
    const curved=poly(leg(.32,bend),leg(.72,bend*.68));
    line=dry(curved)?curved:dry(direct)?direct:[];
    if(!line.length){
     for(const n of [5,-5,10,-10,16,-16]){
      const option=poly(leg(.30,n),leg(.68,n));
      if(dry(option)){line=option;break;}
     }
    }
    if(segmentCache.size>2200)segmentCache.delete(segmentCache.keys().next().value);
    line=straightWaterCrossings(line,t=>waterTile(terrain(seed,t.x,t.y)));
    segmentCache.set(edge,line);
   }
   const level=isHub(q)&&isHub(p)?'major':'town';
   for(let i=0;i<line.length;i++){
    const z=line[i];if(Math.floor(z.x/SIDE)!==cx||Math.floor(z.y/SIDE)!==cy)continue;
    const id=cellKey(z.x,z.y);noteLinkBits(links,id,z,line[i-1],line[i+1]);if(tiers.get(id)==='major')continue;
    if(z.bridges?.length)bridges.set(id,z.bridges.map(b=>({...b,kind:level==='major'?'stone':'wood'})));
    tiers.set(id,level);pts.set(id,z.bridges?.some(b=>b.deck)?(level==='major'?'stone':'wood'):terrain(seed,z.x,z.y)==='river'?'wood':level==='major'?'stone':'dirt');
   }
  }
 }
 if(roadsCache.size>512)roadsCache.delete(roadsCache.keys().next().value);
 roadsCache.set(id,pts);roadTierCache.set(pts,tiers);roadLinkCache.set(pts,links);nativeBridgePlans.set(pts,bridges);return pts;
}
// Native roads are an immutable function of the seed and source cell. A
// resource harvest, NPC update or new construction must not re-survey them.
const nativeRoadCells=new WeakMap();
function nativeRoad(s,x,y){
 const source=plateSource(s,x,y);
 if(source){[x,y]=source;if(!Number.isFinite(x))return null;}
 if(s.atlas?.length){const roads=existingRoads(s,...chunkAt(x,y));return roads.size?{roads,key:cellKey(x,y),x,y}:null;}
 let cache=nativeRoadCells.get(s);
 if(!cache||cache.seed!==s.seed||cache.gen!==s.settlementGen){
  cache={seed:s.seed,gen:s.settlementGen,cells:new Map()};nativeRoadCells.set(s,cache);
 }
 const key=cellKey(x,y),known=cache.cells.get(key);
 if(known!==undefined)return known;
 const roads=existingRoads(s.seed,...chunkAt(x,y),s.settlementGen),row=roads.size?{roads,key,x,y}:null;
 if(cache.cells.size>=32768)cache.cells.clear();
 cache.cells.set(key,row);return row;
}
export function roadAt(s,x,y){
 const k=cellKey(x,y),built=s.roads[k];if(built)return built;
 if(s.removedRoads?.[k])return null;
 const row=nativeRoad(s,x,y);return row?.roads.get(row.key)??null;
}
// The road body and deck share these world-space widths with both views.
// The very soft verge outside the nominal road edge is decorative.
export const STREET_WIDTH=Object.freeze({major:1.02,town:.68,home:.36,foot:.15});
const SETTLEMENT_STREET_WIDTH=Object.freeze({major:1.56,town:1.36});
export const settlementStreetWidth=tier=>SETTLEMENT_STREET_WIDTH[tier]??STREET_WIDTH[tier];
// Only paved cells recorded by a new settlement survey are widened. The
// road layer and connectivity still have one centerline tile per segment.
export const roadWidthAt=(s,x,y,tier=roadTier(s,x,y))=>s.roadWidths?.[cellKey(x,y)]===1?settlementStreetWidth(tier):STREET_WIDTH[tier];
export function roadTier(s,x,y){
 const k=cellKey(x,y),own=s.roadTypes?.[k];if(own)return own;
 if(s.roads[k])return 'town';
 if(s.removedRoads?.[k])return s.footpaths?.[k]?'foot':null;
 const row=nativeRoad(s,x,y);
 return (row&&roadTierCache.get(row.roads)?.get(row.key))??(s.footpaths?.[k]?'foot':null);
}
const roadTopology=new WeakMap();
const roadSteps=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
const linkBit=(dx,dy)=>{const i=roadSteps.findIndex(p=>p[0]===dx&&p[1]===dy);return i<0?0:1<<i;};
function noteLinkBits(links,id,a,b,c){
 let bits=links.get(id)??0;for(const q of [b,c])if(q)bits|=linkBit(q.x-a.x,q.y-a.y);links.set(id,bits);
}
export function addRoadLink(s,a,b){
 if(!a||!b)return;
 const bit=linkBit(b.x-a.x,b.y-a.y);if(!bit)return;
 const map=s.roadLinks??={},x=cellKey(a.x,a.y),y=cellKey(b.x,b.y);
 const beforeX=map[x]??0,beforeY=map[y]??0;
 map[x]=beforeX|bit;map[y]=beforeY|linkBit(a.x-b.x,a.y-b.y);
 if(map[x]!==beforeX||map[y]!==beforeY)roadTopology.set(s,(roadTopology.get(s)??0)+1);
}
// Keep procedural surfaces, bridge collision, and cached road edges in sync.
export function eraseRealmRoad(s,x,y){
 const k=cellKey(x,y),native=nativeRoad(s,x,y);
 if(native?.roads.has(native.key))(s.removedRoads??={})[k]=true;
 for(const field of ['roads','roadTypes','roadLinks','roadBridges','roadLines','roadWidths','roadOwners','footpaths','treads'])
  if(s[field])delete s[field][k];
 for(const [dx,dy] of roadSteps){
  const adj=cellKey(x+dx,y+dy);
  if(!s.roadLinks?.[adj])continue;
  const remain=s.roadLinks[adj]&~linkBit(-dx,-dy);
  if(remain)s.roadLinks[adj]=remain;else delete s.roadLinks[adj];
 }
 s.roadEditRevision=(s.roadEditRevision??0)+1;
 s.mapRevision=(s.mapRevision??0)+1;
}
export function roadLinked(s,x,y,u,v){
 const a=cellKey(x,y),b=cellKey(u,v),dx=u-x,dy=v-y,bit=linkBit(dx,dy),opp=linkBit(-dx,-dy);
 if(!bit)return false;
 if((s.removedRoads?.[a]&&!roadTier(s,x,y))||(s.removedRoads?.[b]&&!roadTier(s,u,v)))return false;
 if(s.footpaths?.[a]||s.footpaths?.[b])return !dx||!dy;
 if((s.roadLinks?.[a]??0)&bit||(s.roadLinks?.[b]??0)&opp)return true;
 // Support player-laid dirt from older saves without accidentally connecting parallel, planned streets.
 if(s.roads[a]&&!s.roadTypes?.[a]||s.roads[b]&&!s.roadTypes?.[b])return true;
 const row=nativeRoad(s,x,y);
 if(!row)return false;
 const target=plateSource(s,u,v)??[u,v];
 return !!((roadLinkCache.get(row.roads)?.get(row.key)??0)&linkBit(target[0]-row.x,target[1]-row.y));
}
const planRoadAlignment=createRoadAlignment({
 fixed:(s,x,y)=>{
  const row=nativeRoad(s,x,y),plans=row&&nativeBridgePlans.get(row.roads)?.get(row.key);
  return !!plans?.some(p=>!p.deck);
 },
 version:s=>[s.settlementGen,s.seed,s.geology?.revision??0,s.atlas?.length??0,roadTopology.get(s)??0,s.roadEditRevision??0,!s.directed?s.mapRevision:0].join('/'),
 neighbours:(s,x,y)=>{
  if(!roadTier(s,x,y)||roadTier(s,x,y)==='foot')return [];
  const result=[];
  for(const [dx,dy] of roadSteps){
   const u=x+dx,v=y+dy,t=roadTier(s,u,v);
   if(t&&t!=='foot'&&roadLinked(s,x,y,u,v))result.push({x:u,y:v});
  }
  return result;
 }
});
export function exactRoadAt(s,x,y){return s.roadLines?.[cellKey(x,y)]??null;}
export function setExactRoad(s,x,y,line,legacy,flatZ,bridgeGrade){
 const k=cellKey(x,y),map=s.roadLines??={},row=map[k]??{legacy,lines:[]};
 const duplicate=row.lines.find(a=>sameRoadLine(a,line));
 if((duplicate||row.lines.length>=8)&&!Number.isFinite(flatZ)&&!bridgeGrade)return;
 map[k]={...row,lines:duplicate||row.lines.length>=8?row.lines:[...row.lines,line],
  ...(Number.isFinite(flatZ)&&(duplicate||row.lines.length<8)?{flatZ,bridgeLine:duplicate??line}:null),...(bridgeGrade?{bridgeGrade}:null)};
 roadTopology.set(s,(roadTopology.get(s)??0)+1);
}
export function roadGeometryAt(s,x,y){
 const tier=roadTier(s,x,y);
 if(tier==='foot')return {x:x+.5,y:y+.5,edges:roadSteps.filter(([dx,dy])=>roadTier(s,x+dx,y+dy)&&roadLinked(s,x,y,x+dx,y+dy))
  .map(([dx,dy])=>({dx,dy,x:x+.5+dx*.5,y:y+.5+dy*.5}))};
 return planRoadAlignment.at(s,x,y);
}
// Keep the nominal traveled footprint independent of the decorative verge,
// fog and camera. Legacy roads use the same aligned spans as new, float roads.
// mapRevision also changes for foliage, livestock, construction progress
// and many other non-geometric events. Retain exact navigation geometry
// when all of its input banks are still identical. Large/annexed realms use
// the original conservative revision invalidation instead of serializing
// an unbounded landscape. No derived state is saved or sent to peers.
const surfaceRevisions=new WeakMap();
const groundBanks=['fineEarth','terrainGrade','earth','tileEarth','riverBeds','sedimentBed','footpaths','voxelStrata'];
const roadMaskBanks=['roadBridges','roads','roadLines'];
const roadBanks=[...roadMaskBanks,'roadTypes','roadLinks','roadWidths','removedRoads'];
function surfaceRevisionsFor(s){
 const before=surfaceRevisions.get(s),revision=s.mapRevision??0,topology=roadTopology.get(s),geo=s.geology,g=geo?.revision,drift=geo?.drift;
 const baseSame=before&&before.geo===geo&&before.g===g&&before.drift===drift&&before.geoVersion===geo?.version&&before.directed===s.directed&&before.retribution===s.retribution&&before.seed===s.seed&&before.gen===s.settlementGen&&before.atlas===s.atlas&&before.volume===s.waterVolumeVersion&&before.depth===s.waterBodyVolume&&before.packing===s.waterPacking;
 const same=baseSame&&before.volumeRevision===(s.volumetricTerrain?.revision??0)&&before.volumeMode===s.volumetricTerrainVersion&&before.featureRevision===(s.volumetricFeatureRevision??0);
 if(baseSame&&before.revision===revision&&before.topology===topology&&before.earth===s.fineEarth&&before.roads===s.roads&&before.bridges===s.roadBridges){
  if(same)return before;
  const row={...before,volumeRevision:s.volumetricTerrain?.revision??0,volumeMode:s.volumetricTerrainVersion,featureRevision:s.volumetricFeatureRevision??0,ground:{},road:{}};
  surfaceRevisions.set(s,row);return row;
 }
 let gs=null,rs=null,size=0;
 const ocean=baseSame?before.ocean:new Map();
 if(!s.atlas?.length){
  for(const key of groundBanks){size+=Object.keys(s[key]??{}).length;if(size>14000)break;}
  if(size<=14000){
   for(const key of roadBanks){size+=Object.keys(s[key]??{}).length;if(size>20000)break;}
   if(size<=20000){
    // Roads alter the underlying bed only where the legacy deep-sea mask
    // applies. Dry construction changes bridge/road paths, not hill heights.
    const wetMask=[];
    if(s.waterVolumeVersion===1)for(const field of roadMaskBanks)for(const [key,value] of Object.entries(s[field]??{})){
     if(!value)continue;
     let wet=ocean.get(key);if(wet===undefined){
      const [x,y]=key.split(',').map(Number);wet=naturalRealmTerrain(s,x,y)==='ocean';
      if(ocean.size>=32768)ocean.clear();ocean.set(key,wet);
     }
     if(wet)wetMask.push(key);
    }
    gs=JSON.stringify([...groundBanks.map(k=>s[k]??null),wetMask]);
    rs=JSON.stringify(roadBanks.map(k=>s[k]??null));
   }
  }
 }
 const baseGround=baseSame&&gs!==null&&gs===before.gs?before.baseGround:{};
 const ground=same&&gs!==null&&gs===before.gs?before.ground:{};
 const road=same&&ground===before?.ground&&rs!==null&&rs===before.rs&&topology===before.topology?before.road:{};
 const row={revision,topology,geo,g,drift,volumeRevision:s.volumetricTerrain?.revision??0,volumeMode:s.volumetricTerrainVersion,featureRevision:s.volumetricFeatureRevision??0,geoVersion:geo?.version,directed:s.directed,retribution:s.retribution,seed:s.seed,gen:s.settlementGen,atlas:s.atlas,volume:s.waterVolumeVersion,depth:s.waterBodyVolume,packing:s.waterPacking,earth:s.fineEarth,roads:s.roads,bridges:s.roadBridges,gs,rs,ocean,baseGround,ground,road};
 surfaceRevisions.set(s,row);return row;
}
const roadTravelCache=new WeakMap();
export function roadBodyCell(s,x,y,see=null){
 const tier=roadTier(s,x,y),width=roadWidthAt(s,x,y,tier);
 if(!width)return null;
 const exact=exactRoadAt(s,x,y),shape=!exact||exact.legacy?roadGeometryAt(s,x,y):null;
 const edges=shape?.edges.flatMap(e=>{
  const u=x+e.dx,v=y+e.dy,peer=roadTier(s,u,v);
  const peerWidth=roadWidthAt(s,u,v,peer);
  return peerWidth&&(!see||see(u,v))?[{...e,width:Math.min(width,peerWidth)}]:[];
 })??[];
 const wide=s.roadWidths?.[cellKey(x,y)]===1&&width>STREET_WIDTH[tier];
 const joint=shape&&roadJointNeeded(shape,edges)?(wide?width:Math.min(width,...edges.map(e=>e.width))):0;
 return {tier,width,shape,edges,joint,lines:exact?.lines??[]};
}
export function roadJointNeeded(origin,edges){
 if(edges.length!==2)return true;
 const [a,b]=edges,ax=a.x-origin.x,ay=a.y-origin.y,bx=b.x-origin.x,by=b.y-origin.y;
 return Math.abs(ax*by-ay*bx)>1e-8||ax*bx+ay*by>=0;
}
// A rendered span is a flat-ended strip, not a whole square or a capsule.
// Expose the projection for the deck's longitudinal height interpolation.
function roadStripPhase(u,v,dx,dy,width){
 const l=u*u+v*v,phase=(dx*u+dy*v)/l;
 if(!Number.isFinite(phase)||phase< -1e-8||phase>1+1e-8)return null;
 const cross=dx*v-dy*u;
 return cross*cross<=width*width*l*.25+1e-9?Math.max(0,Math.min(1,phase)):null;
}
// The old one-unit squares remain a sparse storage/route index. Land
// road coverage is the actual half-unit pointy terrain lattice in both views
// and physical travel. Only the deck of a bridge stays a continuous surface.
const roadPaceFor=(kind,tier)=>({stone:1.28,wood:1.17,dirt:1.08}[kind]??1.04)+({major:.22,town:.08,home:.01,foot:0}[tier]??0);
const roadHexReach=TERRAIN_HEX_RADIUS;
// Test a segment against a real hex; this supercover keeps even a very
// narrow track continuous across the six-neighbour lattice without gaps.
const roadHexOffsets=hexCorners(0,0,TERRAIN_HEX_RADIUS);
function roadSegmentEntersHex(a,b,c){
 let lo=0,hi=1;
 const dx=b.x-a.x,dy=b.y-a.y;
 for(let i=0;i<6;i++){
  const u=roadHexOffsets[i],v=roadHexOffsets[(i+1)%6],ex=v.x-u.x,ey=v.y-u.y;
  const at=ex*(a.y-c.y-u.y)-ey*(a.x-c.x-u.x),change=ex*dy-ey*dx;
  if(Math.abs(change)<1e-12){if(at< -1e-9)return false;continue;}
  const t=(-1e-9-at)/change;
  if(change>0)lo=Math.max(lo,t);else hi=Math.min(hi,t);
  if(lo>hi)return false;
 }
 return true;
}
export function roadHexFootprint(a,b,width){
 if(!Number.isFinite(a?.x+a?.y+b?.x+b?.y+width)||width<=0||width>8||Math.hypot(a.x-b.x,a.y-b.y)>201)return [];
 const half=width*.5,reach=Math.max(half,roadHexReach),out=[];
 for(const h of hexesOverRect(Math.min(a.x,b.x)-reach,Math.min(a.y,b.y)-reach,Math.max(a.x,b.x)+reach,Math.max(a.y,b.y)+reach,TERRAIN_HEX_RADIUS)){
  if(roadStripPhase(b.x-a.x,b.y-a.y,h.x-a.x,h.y-a.y,width)!==null||
   roadSegmentEntersHex(a,b,h))out.push(h);
 }
 return out;
}
function roadTravelMemo(s){
 const topology=roadTopology.get(s),revision=surfaceRevisionsFor(s).road;
 let m=roadTravelCache.get(s);
 if(!m||m.revision!==revision||m.topology!==topology||m.roads!==s.roads||m.geo!==s.geology?.revision){
  m={revision,topology,roads:s.roads,geo:s.geology?.revision,rows:new Map(),hexes:new Map()};roadTravelCache.set(s,m);
 }
 if(m.rows.size>8192||m.hexes.size>24000){m.rows.clear();m.hexes.clear();}
 return m;
}
function roadTravelRow(s,m,x,y){
 const id=cellKey(x,y);if(m.rows.has(id))return m.rows.get(id);
 const tier=roadTier(s,x,y),kind=roadAt(s,x,y);
 let row=null;
 if(STREET_WIDTH[tier]&&(tier==='foot'||!roadBridgeAt(s,x,y)?.deck)){
  const body=roadBodyCell(s,x,y),cells=new Map();
  const add=h=>cells.set(hexKey(h.q,h.r),h);
  if(body.shape){
   if(body.joint){
    const {x:u,y:v}=body.shape,half=body.joint*.5;
    for(const h of hexesOverRect(u-half,v-half,u+half,v+half,TERRAIN_HEX_RADIUS))
     if((h.x-u)**2+(h.y-v)**2<=half*half+1e-9)add(h);
    const [q,r]=terrainHex(u,v);add({q,r,...hexCenter(q,r,TERRAIN_HEX_RADIUS)});
   }
   for(const edge of body.edges)for(const h of roadHexFootprint(body.shape,edge,edge.width))add(h);
  }
  for(const span of body.lines)for(const h of roadHexFootprint(...roadLinePoints({x,y,line:span}),body.width))add(h);
  row={x,y,tier,kind,pace:roadPaceFor(kind,tier),cells};
 }
 m.rows.set(id,row);return row;
}
function roadHexInMemo(s,m,q,r){
 const id=hexKey(q,r);if(m.hexes.has(id))return m.hexes.get(id);
 const h=hexCenter(q,r,TERRAIN_HEX_RADIUS),tx=Math.floor(h.x),ty=Math.floor(h.y);
 let best=null;
 // Alignment may place a span at the edge of its old square's index.
 // A two-square halo also covers the full-width town roads.
 for(let j=ty-2;j<=ty+2;j++)for(let i=tx-2;i<=tx+2;i++){
  const row=roadTravelRow(s,m,i,j);
  if(row?.cells.has(id)&&(!best||row.pace>best.pace+1e-9))best=row;
 }
 const result=best?{q,r,...h,tier:best.tier,kind:best.kind,pace:best.pace,ownerX:best.x,ownerY:best.y}:null;
 m.hexes.set(id,result);return result;
}
export function roadHexSurfaceAt(s,q,r){
 if(!Number.isSafeInteger(q)||!Number.isSafeInteger(r))return null;
 return roadHexInMemo(s,roadTravelMemo(s),q,r);
}
export function roadLandHexesForCell(s,x,y){
 const m=roadTravelMemo(s),row=roadTravelRow(s,m,x,y),out=[];
 if(row)for(const h of row.cells.values()){
  const a=roadHexInMemo(s,m,h.q,h.r);
  if(a?.ownerX===x&&a.ownerY===y)out.push(a);
 }
 return out;
}
export function roadPace(s,x,y,ignoreSnow=false,includeWorked=true){
 let speed=includeWorked&&workedRoadAt(s,x,y)?WORKED_ROAD_PACE:0;
 // A bridge is never hex rasterized; its deck stays straight and graded.
 const bridge=roadBridgeSurface(s,x,y);
 if(bridge)speed=Math.max(speed,roadPaceFor(bridge.kind,bridge.tier));
 const [q,r]=terrainHex(x,y),land=roadHexSurfaceAt(s,q,r);
 if(land)speed=Math.max(speed,land.pace);
 // A trace leaves the road usable, a complete white layer hides it.
 if(speed&&!ignoreSnow&&s.fineSnowVersion===1){
  const [q,r]=terrainHex(x,y);
  const snow=fineSnowUnits(s,q,r);
  if(snow>=FINE_SNOW_VOXEL)return 0;
  if(snow>0)speed=1+(speed-1)*(1-snow/FINE_SNOW_VOXEL);
 }
 return speed;
}
// A bridge is a horizontal extension of the landing roads, never a water-
// relative platform. Old elevation entries identify bridge cells only.
const bridgeTilesCache=new WeakMap(),bridgeAbsentCache=new WeakMap(),BRIDGE_SPAN_LIMIT=512;
export const BRIDGE_LOOKUP_PAD=3;
export const bridgeLaneWidth=(tier,roadWidth=0)=>3*Math.max(1.08,STREET_WIDTH[tier]??STREET_WIDTH.town,roadWidth);
export const bridgeLandingHeight=(s,x,y)=>gradeGround(s,gradeSampler(s),x,y);
function bridgeMemo(s){
  let m=bridgeTilesCache.get(s);const revisions=surfaceRevisionsFor(s),rev=revisions.road;
  if(!m||m.rev!==rev||m.geo!==s.geology?.revision||m.bridges!==s.roadBridges||m.roads!==s.roads||m.topology!==roadTopology.get(s)){
   // A proven road-free tile cannot become a bridge due to soil, footpath,
   // or water-height changes. Retain only those negative results across
   // geometric refreshes, with the exact road/source signature.
   let absent=null;
   if(revisions.rs!==null&&!s.atlas?.length){
    absent=bridgeAbsentCache.get(s);
    if(!absent||absent.rs!==revisions.rs||absent.geo!==s.geology||absent.g!==s.geology?.revision||absent.drift!==s.geology?.drift||absent.seed!==s.seed||absent.gen!==s.settlementGen||absent.topology!==revisions.topology){
     absent={rs:revisions.rs,geo:s.geology,g:s.geology?.revision,drift:s.geology?.drift,seed:s.seed,gen:s.settlementGen,topology:revisions.topology,tiles:new Set(),windows:new Set()};
     bridgeAbsentCache.set(s,absent);
    }
   }
   m={rev,geo:s.geology?.revision,bridges:s.roadBridges,roads:s.roads,topology:roadTopology.get(s),rows:new Map(),raw:new Map(),levels:new Map(),near:new Map(),absent};bridgeTilesCache.set(s,m);
  }
  if(m.raw.size>=22000){m.rows.clear();m.raw.clear();m.levels.clear();m.near.clear();}
  return m;
}
function surveyedBridgeRows(s,x,y){
 const exact=exactRoadAt(s,x,y);
 if(exact?.bridgeGrade)return [exact.bridgeGrade,...(exact.bridgeGrade.other?[exact.bridgeGrade.other]:[])];
 if(exact||s.removedRoads?.[cellKey(x,y)])return null;
 const native=nativeRoad(s,x,y),plans=native&&nativeBridgePlans.get(native.roads)?.get(native.key);
 if(!plans)return null;
 return plans.map(({line,banks,deck,kind})=>{
  const [ax,ay,bx,by]=banks,za=bridgeLandingHeight(s,x+ax,y+ay),zb=bridgeLandingHeight(s,x+bx,y+by),
   dx=bx-ax,dy=by-ay,den=dx*dx+dy*dy;
  const z=(u,v)=>za+(zb-za)*((u-ax)*dx+(v-ay)*dy)/den;
  return {line,z0:z(line[0],line[1]),z1:z(line[2],line[3]),deck,kind};
 });
}
function gradedBridge(s,x,y,a,rows){
 const width=bridgeLaneWidth(a.tier,roadWidthAt(s,x,y,a.tier));
 const first=rows[0],l=first.line,deck=rows.some(r=>r.deck);
 // Bank pieces meet at their dry road center. Intermediate pieces meet
 // at their exact midpoint, giving the same slopes to render and travel.
 const bankAtStart=!deck&&Math.abs(l[0]-.5)<1e-7&&Math.abs(l[1]-.5)<1e-7;
 const t=deck?.5:bankAtStart?0:1;
 const center={x:x+l[0]+(l[2]-l[0])*t,y:y+l[1]+(l[3]-l[1])*t,height:first.z0+(first.z1-first.z0)*t};
 // Manually surveyed banks can start at any fractional segment midpoint.
 if(!deck&&first.bank!=null){const u=first.bank?0:1;center.x=x+l[u*2];center.y=y+l[u*2+1];center.height=u?first.z1:first.z0;}
 const edges=[];
 for(const r of rows){
  const [u,v,k,h]=r.line;
  for(const [ex,ey,height] of [[x+u,y+v,r.z0],[x+k,y+h,r.z1]]){
   if(Math.hypot(ex-center.x,ey-center.y)<1e-8)continue;
   const dx=Math.floor(ex+(ex-center.x)*1e-7)-x,dy=Math.floor(ey+(ey-center.y)*1e-7)-y;
   edges.push({x:ex,y:ey,height,width,dx,dy});
  }
 }
 const slope=(first.z1-first.z0)/Math.max(1e-10,Math.hypot(l[2]-l[0],l[3]-l[1]));
 const vx=l[2]-l[0],vy=l[3]-l[1],len=Math.hypot(vx,vy),gx=slope*vx/len,gy=slope*vy/len;
 const span=[gx,gy,center.height-gx*center.x-gy*center.y].map(n=>Math.round(n*1e6)).join('/');
 return {...center,graded:true,span,kind:first.kind??(a.kind==='dirt'?'wood':a.kind),tier:a.tier,deck,width,edges,flat:true};
}
function bridgeCenter(s,m,x,y){
  const id=cellKey(x,y);
  if(m.raw.has(id))return m.raw.get(id);
  if(m.absent?.tiles.has(id)){m.raw.set(id,null);return null;}
  const kind=roadAt(s,x,y);
  if(!kind){
   if(m.absent){if(m.absent.tiles.size>=65536)m.absent.tiles.clear();m.absent.tiles.add(id);}
   m.raw.set(id,null);return null;
  }
  const exact=exactRoadAt(s,x,y),stored=s.roadBridges?.[id],graded=surveyedBridgeRows(s,x,y);
  const deck=graded?graded.some(r=>r.deck):(kind==='wood'||kind==='stone')&&(Number.isFinite(stored)&&stored>0||waterTile(terrain(s,x,y)));
  const q={x,y,kind,deck,tier:roadTier(s,x,y),flatZ:exact?.flatZ,graded};
  m.raw.set(id,q);return q;
}
function bridgeLineAt(s,q){
  const exact=exactRoadAt(s,q.x,q.y);
  return exact?.bridgeLine??(!exact?.legacy?exact?.lines[0]:null);
}
function bridgeShape(s,q,neighbours){
  const {x,y}=q,line=bridgeLineAt(s,q),shape=roadGeometryAt(s,x,y);
  if(!line)return shape;
  const [from,to]=roadLinePoints({x,y,line}),edges=[],remaining=[from,to];
  for(const n of neighbours){
   const peer=exactRoadAt(s,n.spot.x,n.spot.y),at=peer?.lines.flatMap(l=>roadLinePoints({x:n.spot.x,y:n.spot.y,line:l}));
   let i=remaining.findIndex(p=>at?.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<1e-6));
   if(i<0&&!peer?.lines.length){
    i=remaining.findIndex(p=>Math.floor(p.x+n.dx*1e-6)===n.spot.x&&Math.floor(p.y+n.dy*1e-6)===n.spot.y);
   }
   if(i>=0)edges.push({...remaining.splice(i,1)[0],dx:n.dx,dy:n.dy});
  }
  for(const p of remaining)edges.push({...p,dx:0,dy:0});
  return {x:(from.x+to.x)*.5,y:(from.y+to.y)*.5,edges};
}
function bridgeNeighbours(s,m,q){
  const list=[];
  for(const [dx,dy] of roadSteps){
   const a=bridgeCenter(s,m,q.x+dx,q.y+dy);
   if(a&&roadLinked(s,q.x,q.y,a.x,a.y))list.push({dx,dy,spot:a});
  }
  const exact=bridgeLineAt(s,q);
  if(exact){
   const shape=bridgeShape(s,q,list);
   return list.filter(n=>shape.edges.some(e=>e.dx===n.dx&&e.dy===n.dy));
  }
  return list;
}
function bridgeCenterPoint(s,q){
  const line=bridgeLineAt(s,q);
  if(!line)return roadGeometryAt(s,q.x,q.y);
  const [a,b]=roadLinePoints({x:q.x,y:q.y,line});
  return {x:(a.x+b.x)*.5,y:(a.y+b.y)*.5};
}
function levelBridgeSpan(s,m,start){
  const key=cellKey(start.x,start.y);
  if(m.levels.has(key))return m.levels.get(key);
  const seen=new Set([key]),queue=[start];
  let floor=-Infinity,bank=Infinity,survey=Infinity,width=0;
  for(let i=0;i<queue.length;i++){
   const q=queue[i],center=bridgeCenterPoint(s,q);
   floor=Math.max(floor,bridgeLandingHeight(s,center.x,center.y));
   width=Math.max(width,bridgeLaneWidth(q.tier,roadWidthAt(s,q.x,q.y,q.tier)));
   if(Number.isFinite(q.flatZ))survey=Math.min(survey,q.flatZ);
   for(const {spot:a} of bridgeNeighbours(s,m,q)){
    if(!a.deck){
     const landing=bridgeCenterPoint(s,a);
     // A surveyed plane is stable while its mate is still under construction.
     // Existing unsurveyed bridges fall back to their lower connected road.
     bank=Math.min(bank,bridgeLandingHeight(s,landing.x,landing.y));continue;
    }
    const k=cellKey(a.x,a.y);
    if(!seen.has(k)&&queue.length<BRIDGE_SPAN_LIMIT){seen.add(k);queue.push(a);}
   }
  }
  const height=Number.isFinite(survey)?survey:Number.isFinite(bank)?bank:floor;
  const level={height,width};
  if(queue.length===BRIDGE_SPAN_LIMIT){m.levels.set(key,level);return level;}
  for(const k of seen)m.levels.set(k,level);
  return level;
}
export function bridgeJointWidth(b){
  return !b.flat&&roadJointNeeded(b,b.edges)?Math.min(b.width,...b.edges.map(e=>e.width)):0;
}
export function roadBridgeAt(s,x,y,memo=bridgeMemo(s)){
  x=Math.floor(x);y=Math.floor(y);
  const id=cellKey(x,y);
  if(memo.rows.has(id))return memo.rows.get(id);
  const done=q=>{memo.rows.set(id,q);return q;};
  const a=bridgeCenter(s,memo,x,y);
  if(!a||!a.deck&&!['town','home','major'].includes(a.tier))return done(null);
  if(a.graded)return done(gradedBridge(s,x,y,a,a.graded));
  const neighbours=bridgeNeighbours(s,memo,a),incoming=neighbours.filter(q=>q.spot.deck);
  if(!a.deck&&!incoming.length)return done(null);
  const shape=bridgeShape(s,a,neighbours);
  // Dry landing cells carry just the inner half-strip to the road center;
  // their remaining roadway still follows terrain and is painted normally.
  const level=levelBridgeSpan(s,memo,a.deck?a:incoming[0].spot);
  const edges=shape.edges.filter(e=>a.deck||incoming.some(q=>e.dx===q.dx&&e.dy===q.dy))
   .map(e=>({...e,height:level.height,width:level.width}));
  if(!edges.length)return done(null);
  return done({x:shape.x,y:shape.y,kind:a.deck?a.kind:incoming[0].spot.kind,tier:a.tier,height:level.height,deck:a.deck,width:level.width,edges,flat:true});
}
function bridgeSurfaceIn(q,x,y){
  if(!q)return null;
  const dx=x-q.x,dy=y-q.y;
  let best=null;
  for(const e of q.edges){
   const ex=e.x-q.x,ey=e.y-q.y,t=roadStripPhase(ex,ey,dx,dy,e.width);
   if(t===null)continue;
   const gap=(dx-t*ex)**2+(dy-t*ey)**2;
   if(!best||gap<best.gap)best={gap,height:q.height+(e.height-q.height)*t,deck:q.deck,kind:q.kind,tier:q.tier,graded:q.graded,span:q.span};
  }
  return best;
}
export function roadBridgeCandidates(s,i,j,memo=bridgeMemo(s)){
 // Three-times-wide shoulders can reach up to three work tiles away.
 // Candidate footprints are gathered once per local tile for movement and picking.
 const id=cellKey(i,j);
 let near=memo.near.get(id);
 if(!near){
  near=[];
  if(memo.absent?.windows.has(id))return near;
  const here=roadBridgeAt(s,i,j,memo);if(here)near.push(here);
  let hasRoad=!!bridgeCenter(s,memo,i,j);
  for(let v=-BRIDGE_LOOKUP_PAD;v<=BRIDGE_LOOKUP_PAD;v++)for(let u=-BRIDGE_LOOKUP_PAD;u<=BRIDGE_LOOKUP_PAD;u++){
   if(!u&&!v)continue;
   const center=bridgeCenter(s,memo,i+u,j+v);
   if(!center)continue;
   hasRoad=true;
   const candidate=roadBridgeAt(s,i+u,j+v,memo);
   if(candidate)near.push(candidate);
  }
  if(!hasRoad&&memo.absent){if(memo.absent.windows.size>=16000)memo.absent.windows.clear();memo.absent.windows.add(id);}
  if(memo.near.size>3200)memo.near.clear();
  memo.near.set(id,near);
 }
 return near;
}
function roadBridgeSurface(s,x,y,probe=null){
 const i=Math.floor(x),j=Math.floor(y);
 let q;
 if(probe){
  const memo=probe.memo??=bridgeMemo(s);
  if(probe.x!==i||probe.y!==j){probe.x=i;probe.y=j;probe.near=null;probe.deck=roadBridgeAt(s,i,j,memo);}
  q=probe.deck;if(q)probe.hasBridge=true;
 }else q=roadBridgeAt(s,i,j);
 let best=bridgeSurfaceIn(q,x,y);
 if(best!==null)return best;
 const candidates=probe?(probe.near??=roadBridgeCandidates(s,i,j,probe.memo)):roadBridgeCandidates(s,i,j);
 if(probe&&candidates.length)probe.hasBridge=true;
 for(const candidate of candidates){
   const pick=bridgeSurfaceIn(candidate,x,y);
   if(pick&&(!best||pick.gap<best.gap))best=pick;
  }
  return best;
}
export const roadSurfaceHeight=(s,x,y)=>roadBridgeSurface(s,x,y)?.height??null;
// A deck is a physical supporting surface, not the river bed below it.
// Ignore an overhead deck only for an actor explicitly on the underpass.
export function realmGroundSupport(s,x,y,under=false){
 const ground=groundHeight(s,x,y);
 const deck=under?null:roadSurfaceHeight(s,x,y);
 return deck===null?ground:Math.max(ground,deck);
}
export const WALL_STEP=2;
export const wallKey=(a,b)=>a.x===b.x?'v:'+a.x+','+Math.min(a.y,b.y):'h:'+Math.min(a.x,b.x)+','+a.y;
export function wallRun(a,b){
 const snap=v=>Math.round(v/WALL_STEP)*WALL_STEP;
 const x=snap(a.x),y=snap(a.y),tx=snap(b.x),ty=snap(b.y),hx=Math.abs(tx-x)>=Math.abs(ty-y);
 let cur={x,y};const out=[];
 const d=hx?tx-x:ty-y;
 for(let i=Math.abs(d)/WALL_STEP;i>0;i--){
  const n={x:cur.x+(hx?WALL_STEP*Math.sign(d):0),y:cur.y+(!hx?WALL_STEP*Math.sign(d):0)};
  out.push({id:wallKey(cur,n),a:cur,b:n,x:(cur.x+n.x)/2,y:(cur.y+n.y)/2});cur=n;
 }
 return out;
}
const WALL_ID_SCALE=1000000;
function floatWallKey(a,b){
 const A=[a.x,a.y],B=[b.x,b.y],ordered=A[0]<B[0]||A[0]===B[0]&&A[1]<=B[1]?[...A,...B]:[...B,...A];
 return 'f:'+ordered.map(v=>Math.round(v*WALL_ID_SCALE)).join(',');
}
export function placementWallRun(s,a,b){
 const span=Math.hypot(b.x-a.x,b.y-a.y);
 if(!Number.isFinite(span)||span>96)return [];
 let start=a,end=b,da=.27,db=.27;
 function snap(w){
  for(const q of [w.a,w.b]){
   if(!q)continue;
   const u=distance(a,q),v=distance(b,q);
   if(u<da){start=q;da=u;}
   if(v<db){end=q;db=v;}
  }
 }
 for(const w of Object.values(s.walls??{}))snap(w);
 for(const j of Object.values(s.roadJobs??{}))if(j.project==='wall'&&j.phase!=='complete')for(let i=j.i;i<j.tiles.length;i++)snap(j.tiles[i]);
 const length=distance(start,end),count=Math.ceil(length/WALL_STEP);
 if(length<.4||count>48)return [];
 const point=i=>i===0?{x:start.x,y:start.y}:i===count?{x:end.x,y:end.y}:
  {x:start.x+(end.x-start.x)*i/count,y:start.y+(end.y-start.y)*i/count};
 return Array.from({length:count},(_,i)=>{
  const a=point(i),b=point(i+1);
  return {id:floatWallKey(a,b),a,b,x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,shifted:true};
 });
}
const offsetWallMaps=new WeakMap();
function wallOffsets(s){
 if(!s.movedWalls)return null;
 let cache=offsetWallMaps.get(s);
 if(cache?.revision===s.mapRevision)return cache.grid;
 const grid=new Map();
 for(const w of Object.values(s.walls??{}))if(w.shifted){
  for(let x=Math.floor((Math.min(w.a.x,w.b.x)-1)/4);x<=Math.floor((Math.max(w.a.x,w.b.x)+1)/4);x++)
   for(let y=Math.floor((Math.min(w.a.y,w.b.y)-1)/4);y<=Math.floor((Math.max(w.a.y,w.b.y)+1)/4);y++){
    const k=cellKey(x,y);let row=grid.get(k);if(!row)grid.set(k,row=[]);row.push(w);
   }
 }
 offsetWallMaps.set(s,{revision:s.mapRevision,grid});return grid;
}
const wallGateClear=(w,gateAllows)=>w.gate?.open||w.gate&&gateAllows?.(w);
const staticWallAt=(walls,gateAllows,id)=>{const w=walls[id];return w&&!w.shifted&&!wallGateClear(w,gateAllows)?w:null;};
export function wallContactAt(s,x,y,tolerance=.20,gateAllows=null){
 if(!s.walls)return null;
 // Path planning can account for gated access without changing collision or
 // sight for anyone else. All physical strikes still see the real door.

 if(s.fortifications===1)for(const w of nearbyFortWalls(s,x,y))if(!wallGateClear(w,gateAllows)&&fortSegmentGap(w,x,y)<=Math.max(tolerance,FORT_WIDTH*.5))return w;
 // A displaced segment keeps its ID but uses its real endpoints for cover.
 const index=wallOffsets(s);
 const moved=index?.get(cellKey(Math.floor(x/4),Math.floor(y/4)));
 if(moved)for(const w of moved){
  if(wallGateClear(w,gateAllows))continue;
  const dx=w.b.x-w.a.x,dy=w.b.y-w.a.y;
  const t=Math.max(0,Math.min(1,((x-w.a.x)*dx+(y-w.a.y)*dy)/Math.max(.0001,dx*dx+dy*dy)));
  if(Math.hypot(x-w.a.x-dx*t,y-w.a.y-dy*t)<=tolerance)return w;
 }
 const walls=s.walls;
 let gx=Math.round(x/WALL_STEP)*WALL_STEP,gy=Math.round(y/WALL_STEP)*WALL_STEP;
 if(Math.abs(y-gy)<=tolerance){
  const u=Math.floor(x/WALL_STEP)*WALL_STEP;
  const wall=(staticWallAt(walls,gateAllows,'h:'+u+','+gy)||x-u<tolerance&&staticWallAt(walls,gateAllows,'h:'+(u-WALL_STEP)+','+gy)||u+WALL_STEP-x<tolerance&&staticWallAt(walls,gateAllows,'h:'+(u+WALL_STEP)+','+gy));if(wall)return wall;
 }
 if(Math.abs(x-gx)<=tolerance){
  const v=Math.floor(y/WALL_STEP)*WALL_STEP;
  const wall=(staticWallAt(walls,gateAllows,'v:'+gx+','+v)||y-v<tolerance&&staticWallAt(walls,gateAllows,'v:'+gx+','+(v-WALL_STEP))||v+WALL_STEP-y<tolerance&&staticWallAt(walls,gateAllows,'v:'+gx+','+(v+WALL_STEP)));if(wall)return wall;
 }
 return null;
}
export function wallBlocks(s,x,y,tolerance=.20){return !!wallContactAt(s,x,y,tolerance);}

const terrainFade=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function elevation(seed,x,y,gen=1){
 if(typeof seed==='object'){
  const a=atlasHere(seed,x,y);
  if(a){
   const depth=atlasDepth(a,x,y);
   if(depth<ATLAS_COAST/2)return -5;
   const h=elevation(a.seed,x-a.dx,y-a.dy,a.gen??1);
   return depth>=ATLAS_COAST?h:blend(-5,h,terrainFade((depth-ATLAS_COAST/2)/(ATLAS_COAST/2)));
  }
  gen=seed.settlementGen??1;seed=seed.seed;
 }
 if(x-Math.floor(x)===.5&&y-Math.floor(y)===.5)
  return proceduralSample(seed,x,y,gen,'bed',()=>proceduralElevation(seed,x,y,gen));
 return proceduralElevation(seed,x,y,gen);
}
function proceduralElevation(seed,x,y,gen){
 if(gen>=7){
  const g=realmStrataGeography(seed,x,y,true,gen);
  if(g.h<.38){
   const shelf=g.height-2.65*terrainFade((-g.height-.14)/.51);
   // Preserve shallow tidal beaches, but let the version 8 basin sink
   // past the old shelf as its broad sea-floor field descends.
   const floor=gen>=8?shelf-3.6*terrainFade((-g.height-.45)/.78):shelf;
   return gen>=10&&g.river?.wet?Math.min(floor,g.relief):floor;
  }
  const reservoir=(x-2.5)**2+(y-4.95)**2;
  // Lower the original starter spring basin on both editions alike.
  const startPool=reservoir<1.67**2?.63*(1-terrainFade(Math.sqrt(reservoir)/1.67)):0;
  return g.relief-startPool;
 }
 const d=Math.hypot(x,y),anchor=Math.max(0,Math.min(1,(70-d)/38));
 const h=blend(continentalHeight(seed,x,y,gen),.52+.09*mapNoise(seed,x,y,18,22,gen),anchor);
 const raw=(h-.38)*6,depth=Math.abs(raw);
 // Compress the natural grade around sea level, not the player's earthwork.
 // The monotonic profile keeps the coastline datum and blends into uplands.
 const shelf=raw-Math.sign(raw)*.15*depth/(depth+.24)*(1-terrainFade((depth-.23)/.51));
 if(d<=9||h<=.414||h>=.72)return shelf;
 const stream=Math.abs(worldStream(seed,x,y,gen)-.49);
 if(stream>=.045)return shelf;
 // Widen the shoulder past the nominal stream tile. The bed is shaped
 // continuously by the same stream field; a dry channel remains dry.
 const damp=terrainFade((worldWetness(seed,x,y,gen)-.40)/.055);
 const channel=terrainFade(1-stream/.045)*terrainFade((d-9)/12)*terrainFade((h-.414)/.035)*terrainFade((.72-h)/.05)*damp;
 return shelf-.15*channel;
}
// The stream's reference top follows the longitudinal centreline, not
// the cross-section of the trench. Project nearby cells onto that line
// before picking the surface, so depth does not raise the water level.
// Untouched Strata watershed sectors can use this dry fast path.
// An annex retains its own generation and seam rules.
export function strataWatershedNear(s,cx,cy){
 const gen=s.settlementGen;
 if(gen<9||s.atlas?.length)return true;
 const [ox,oy]=strataOrigin(s.seed,gen);
 return strataWatershedBlock(s.seed,cx*SIDE+.5,cy*SIDE+.5,ox,oy,gen);
}
export function strataRiverProfile(s,x,y){
 const a=atlasHere(s,x,y),gen=(a?a.gen:s.settlementGen)??1;
 if(gen<7||a&&atlasDepth(a,x,y)<ATLAS_COAST+1)return null;
 const localX=x-(a?.dx??0),localY=y-(a?.dy??0);
 return realmStrataGeography(a?.seed??s.seed,localX,localY,true,gen).river;
}
export function strataNaturalHeight(s,x,y){
 const g=geologyAt(s,x,y);if(!g)return elevation(s,x,y);
 const a=atlasHere(s,x,y);
 return geologyBed(g,a?.seed??s.seed,x-(a?.dx??0),y-(a?.dy??0),x,y,(a?a.gen:s.settlementGen)??1);
}
export function riverCrossSection(s,x,y,kind=terrain(s,x,y)){
 if(kind!=='river'&&kind!=='sand')return null;
 const a=atlasHere(s,x+.5,y+.5),seed=a?.seed??s.seed,gen=(a?a.gen:s.settlementGen)??1;
 if(gen>=7){
  const river=strataRiverProfile(s,x+.5,y+.5);if(!river)return null;
  const units=Math.max(1,Math.round(river.depth/waterUnitHeight(s)));
  return {surface:river.surface,units,legacyUnits:units,centre:river.centre};
 }
 const u=x+.5-(a?.dx??0),v=y+.5-(a?.dy??0);
 const centre=worldStream(seed,u-.5,v-.5,gen)-.49;
 const gx=(worldStream(seed,u+.5,v-.5,gen)-worldStream(seed,u-1.5,v-.5,gen))*.5;
 const gy=(worldStream(seed,u-.5,v+.5,gen)-worldStream(seed,u-.5,v-1.5,gen))*.5;
 const norm=gx*gx+gy*gy;
 const shift=norm>1e-9?Math.max(-11,Math.min(11,centre/Math.sqrt(norm)))/Math.sqrt(norm):0;
 const cx=u-shift*gx,cy=v-shift*gy;
 const g=geologyAt(s,x+.5,y+.5);
 const profile=(u,v)=>g?geologyBed(g,seed,u,v,u+(a?.dx??0),v+(a?.dy??0),gen):proceduralElevation(seed,u,v,gen);
 // Blend along the bank-to-centre section but never let the reference
 // rise above the nearby untouched bank. The last short tidal shoulder
 // approaches sea datum without inheriting a deep inland trench.
 const natural=profile(u,v),compact=s.deepRiverVersion===2;
 const datum=kind==='sand'?Math.max(0,Math.min(natural*.36,.07)):Math.min(profile(cx,cy)+.025,natural+.035);
 // The smaller channel also sits slightly below its dry bank. Fade the
 // shift to zero as the river meets the unchanged tidal datum.
 const target=datum-(compact&&kind==='river'?.06*terrainFade((datum-.045)/.105):0);
 const width=Math.abs(centre)/.016;
 let channelCentre=kind==='river'&&width<=.22;
 if(kind==='river'&&!channelCentre){
  // A grid sample can straddle the line without landing exactly on it,
  // especially in a narrow diagonal reach. Deepen the closest sampled
  // river cell across the width, except isolated headwater specks.
  const [nx,ny]=Math.abs(gx)>=Math.abs(gy)?[1,0]:[0,1];
  const closer=([-1,1]).some(sign=>{
   const dx=nx*sign,dy=ny*sign;
   if(terrain(s,x+dx,y+dy)!=='river')return false;
   const gap=Math.abs(worldStream(seed,u-.5+dx,v-.5+dy,gen)-.49);
   return gap<Math.abs(centre)-1e-8||sign<0&&Math.abs(gap-Math.abs(centre))<=1e-8;
  });
  const along=([-1,1]).some(sign=>[-1,0,1].some(side=>
   terrain(s,x+ny*sign+nx*side,y+nx*sign+ny*side)==='river'));
  channelCentre=!closer&&along;
 }
 const deep=kind==='river'?(channelCentre?1:1-terrainFade((width-(compact?.15:.22))/(compact?.85:.78))):0;
 const units=3+Math.round(29*deep);
 const legacyDepth=compact&&kind==='river'?(channelCentre?1:1-terrainFade((width-.22)/.78)):deep;
 return {surface:target,units,legacyUnits:3+Math.round(29*legacyDepth),centre:channelCentre};
}
export const tideLevel=time=>.10*(typeof time==='number'?1:realmOption(time,'tideStrength'))*Math.sin((typeof time==='number'?time:realmSolarClock(time))*Math.PI/110);
function legacyColumnHeight(s,x,y,natural){
 const tile=cellKey(Math.floor(x),Math.floor(y));
 const geo=geologyAt(s,x,y);
 const a=geo?atlasHere(s,x,y):null;
 const bed=natural??(geo?geologyBed(geo,a?.seed??s.seed,Math.floor(x)+.5-(a?.dx??0),Math.floor(y)+.5-(a?.dy??0),Math.floor(x)+.5,Math.floor(y)+.5,(a?a.gen:s.settlementGen)??1):elevation(s,x,y));
 // Legacy chunk adjustments are never rewritten; shovel layers, footpaths,
 // and sediment keep their exact independent units on the shaped bed.
 const grading=s.terrainGrade?.[tile]??0;
 const naturalSea=s.waterVolumeVersion===1&&bed<-.20&&naturalRealmTerrain(s,Math.floor(x),Math.floor(y))==='ocean';
 // Keep the complete intertidal profile unchanged. Farther down, the
 // unchanged tide lies over a seafloor that is one fifth deeper.
 const doubled=s.waterBodyVolume===2;
 const seaDepth=naturalSea&&!s.tileEarth?.[tile]&&!s.voxelStrata?.[tile]&&!s.earth?.[cellKey(...chunkAt(x,y))]&&
   !s.roadBridges?.[tile]&&!s.roads?.[tile]&&!s.roadLines?.[tile]?
   bed*.2*terrainFade((-bed-.20)/.12):0;
 const extraSea=doubled&&seaDepth?(bed+seaDepth)*terrainFade((-bed-.20)/.12):0;
 return bed+seaDepth+extraSea+grading+((s.earth?.[cellKey(...chunkAt(x,y))]??0)+(s.tileEarth?.[tile]??0)-(s.riverBeds?.[tile]??0))/10+((s.sedimentBed?.[tile]??0)-(s.footpaths?.[tile]??0))/100;
}
// Sparse axial columns. Legacy earthwork belongs to the original bed and
// is never multiplied, flattened or regenerated by the finer grid.
export const FINE_LAYER=.1;
// Snow pack is a separate axial column above the soil, never an edit to it.
// Twenty snow units fill a 0.1 terrain voxel. Sixteen units melt to one
// old coarse water packet; the fine-water ledger keeps that volume exact.
export const FINE_SNOW_VOXEL=20, FINE_SNOW_MAX=FINE_SNOW_VOXEL*32, FINE_SNOW_PER_PACKET=16;
export function fineSnowUnits(s,q,r){
 return s.fineSnowVersion===1?s.fineSnow?.[hexKey(q,r)]??0:0;
}
export function fineSnowDepth(s,q,r){return fineSnowUnits(s,q,r)*FINE_LAYER/FINE_SNOW_VOXEL;}
export function compactableSnow(units){return Math.max(0,Math.floor(units/FINE_SNOW_VOXEL)-2)*FINE_SNOW_VOXEL;}
export function finePackedSnowUnits(s,q,r){
 if(s.snowDriftsVersion!==1)return 0;
 const units=fineSnowUnits(s,q,r),saved=s.finePackedSnow?.[hexKey(q,r)];
 return Math.min(units,Number.isSafeInteger(saved)&&saved>0?saved:compactableSnow(units));
}
export function finePackedSnowDepth(s,q,r){return finePackedSnowUnits(s,q,r)*FINE_LAYER/FINE_SNOW_VOXEL;}
export function fineSnowSurface(s,q,r){
 const {x,y}=hexCenter(q,r,TERRAIN_HEX_RADIUS),units=fineSnowUnits(s,q,r),depth=units*FINE_LAYER/FINE_SNOW_VOXEL;
 const deck=roadSurfaceHeight(s,x,y),ice=deck===null&&(s.fineWater?.[hexKey(q,r)]??0)<0;
 const base=deck??(ice?fineWaterCell(s,q,r,{legacy:false,sea:false}).head:null)??groundHeight(s,x,y);
 const packed=finePackedSnowUnits(s,q,r),packedDepth=packed*FINE_LAYER/FINE_SNOW_VOXEL;
 return {q,r,x,y,base,depth,top:base+depth,units,deck,ice,packed,packedDepth,loose:units-packed};
}
// Snow follows a continuous height field rather than a separate block
// face for each cell. Construct the shared six corners and six edge
// centers from adjacent columns; this same ring drives art and footing.
export function snowSurfaceRing(q,r,depth,read){
 const corners=hexCorners(q,r,TERRAIN_HEX_RADIUS);
 const adjacent=neighbors.map(([u,v])=>read(q+u,r+v)??0);
 const ring=[];
 for(let i=0;i<6;i++){
  const a=corners[i],b=corners[(i+1)%6],before=adjacent[(i+5)%6],after=adjacent[i];
  ring.push({...a,depth:before>0&&after>0?(depth+before+after)/3:0});
  ring.push({x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,depth:after>0?(depth+after)*.5:0});
 }
 return ring;
}
const snowFootingMemo=new WeakMap();
function packedSnowFooting(s,q,r,x,y,row){
 const depth=row.packedDepth;
 if(!depth||!s.snowTerrainVersion)return depth;
 const u=x-row.x,v=y-row.y;if(Math.abs(u)+Math.abs(v)<1e-8)return depth;
 const stamp=[s.fineSnowRevision??0,s.mapRevision??0,s.waterRevision??0].join('/');
 let memo=snowFootingMemo.get(s);
 if(!memo||memo.stamp!==stamp||memo.land!==s.fineSnow||memo.packed!==s.finePackedSnow){
  memo={stamp,land:s.fineSnow,packed:s.finePackedSnow,rings:new Map()};
  snowFootingMemo.set(s,memo);
 }
 if(memo.rings.size>4096)memo.rings.clear();
 const key=hexKey(q,r);
 let ring=memo.rings.get(key);
 if(!ring){ring=snowSurfaceRing(q,r,depth,(a,b)=>{
  const h=finePackedSnowDepth(s,a,b);if(!h)return 0;
  if(row.deck===null&&!row.ice&&(s.fineWater?.[hexKey(a,b)]??0)>=0){
   const p=hexCenter(a,b,TERRAIN_HEX_RADIUS);
   return roadSurfaceHeight(s,p.x,p.y)===null?h:0;
  }
  const neighbor=fineSnowSurface(s,a,b);
  return neighbor.ice===row.ice&&(neighbor.deck!==null)===(row.deck!==null)?h:0;
 });memo.rings.set(key,ring);}
 const n=Math.floor((Math.atan2(v,u)*6/Math.PI+13)%12),a=ring[n],b=ring[(n+1)%12];
 const ax=a.x-row.x,ay=a.y-row.y,bx=b.x-row.x,by=b.y-row.y,det=ax*by-ay*bx;
 return Math.max(0,depth+(a.depth-depth)*(u*by-v*bx)/det+(b.depth-depth)*(v*ax-u*ay)/det);
}
// Standing positions follow the cap of snow or exposed ice. No ground,
// foundation or roadway height downstream calls this: those remain bare.
export function fineSnowStandingHeight(s,x,y,bridgeUnder=false){
 const earth=groundHeight(s,x,y),surface=bridgeUnder?null:roadSurfaceHeight(s,x,y),deck=surface===null?null:Math.max(surface,earth);
 if(s.fineSnowVersion!==1)return deck??earth;
 const [q,r]=terrainHex(x,y),units=fineSnowUnits(s,q,r),hasIce=(s.fineWater?.[hexKey(q,r)]??0)<0;
 const ice=!bridgeUnder&&deck===null&&hasIce?fineWaterCell(s,q,r,{legacy:false,sea:false}).head:null;
 if(!units)return deck??ice??earth;
 const layer=fineSnowSurface(s,q,r);
 if(bridgeUnder&&layer.deck!==null)return earth;
 if(layer.deck!==null&&deck===null)return ice??earth;
 if(layer.deck===null&&deck!==null)return deck;
 return (deck??ice??earth)+(s.snowDriftsVersion===1?packedSnowFooting(s,q,r,x,y,layer):layer.depth);
}
export function snowTravelPace(s,x,y){
 if(s.fineSnowVersion!==1||!s.fineSnow)return 1;
 const [q,r]=terrainHex(x,y);
 const depth=fineSnowDepth(s,q,r)-(s.snowDriftsVersion===1?finePackedSnowDepth(s,q,r):0);
 return s.snowDriftsVersion===1?Math.max(.38,1-depth*2.35):Math.max(.42,1-depth*.95);
}
export const VOXEL_TENTHS=100, EXCAVATION_LIMIT=32;
export function excavationNeighbor(p,aim){
 const [q,r]=terrainHex(p.x,p.y);
 const angle=Math.atan2(aim[1],aim[0]),[a,b]=neighbors[(Math.round(angle*3/Math.PI)+6)%6];
 return [q+a,r+b];
}
export function excavationRim(s,q,r){
 const cuts=s.fineEarth;
 if(!cuts)return false;
 return !!(cuts[hexKey(q,r)]?.cuts||neighbors.some(([u,v])=>cuts[hexKey(q+u,r+v)]?.cuts));
}
export function excavationNear(s,x,y){
 return !!s.fineEarth&&fineMemo(s).open.has(cellKey(Math.floor(x),Math.floor(y)));
}
export function excavationLevel(s,q,r,z){
 const row=s.fineEarth?.[hexKey(q,r)];
 const origin=fineColumnHeight(s,q,r)-(row?.n??0)*FINE_LAYER+(row?.cuts?.[row.n]??0)*FINE_LAYER/VOXEL_TENTHS;
 return Math.ceil((z-origin)/FINE_LAYER-1e-7);
}
export function excavationLayer(s,q,r,level){
 const row=s.fineEarth?.[hexKey(q,r)],top=row?.n??0;
 const z=fineColumnHeight(s,q,r)+(level-top+(row?.cuts?.[top]??0)/VOXEL_TENTHS)*FINE_LAYER;
 const taken=row?.cuts?.[level]??0;
 return {z,remaining:level>top?0:VOXEL_TENTHS-taken,top,
  material:level<=top?fineTerrainMaterial(s,q,r,top-level):null};
}
export const EXCAVATION_AIR_WATER=20;
// Partially refilled underground voxels have a dirt floor and open air above.
export function excavationVoidFloor(s,q,r,level){
 const row=s.fineEarth?.[hexKey(q,r)],cut=row?.cuts?.[level]??0;
 if(level>=(row?.n??0)||cut!==VOXEL_TENTHS&&!(cut>0&&row?.fill?.[level]>0))return null;
 return excavationLayer(s,q,r,level).z-FINE_LAYER*cut/VOXEL_TENTHS;
}
export function excavationWaterCapacity(s,q,r,level){
 return excavationVoidFloor(s,q,r,level)==null?0:Math.floor(EXCAVATION_AIR_WATER*(s.fineEarth[hexKey(q,r)].cuts[level]??0)/VOXEL_TENTHS);
}
export function excavationWaterLevel(s,q,r,level){
 const volume=s.fineEarth?.[hexKey(q,r)]?.pools?.[level]??0;
 if(!volume)return null;
 const bottom=excavationVoidFloor(s,q,r,level);
 return bottom==null?null:bottom+FINE_LAYER*volume/EXCAVATION_AIR_WATER;
}
export function excavationSolid(s,x,y,z){
 const [q,r]=terrainHex(x,y),row=s.fineEarth?.[hexKey(q,r)];
 const shore=row?.subclassShore;
 if(shore&&z>=shore.floor&&z<=shore.ceiling+.015){
  const c=hexCenter(q,r,TERRAIN_HEX_RADIUS),dx=Math.abs(x-c.x),dy=Math.abs(y-c.y);
  if(dy<.07&&((Math.abs(dx-.16)<.055)||(dx<.22&&z>=shore.ceiling-.035)))return true;
 }
 if(fineSnowUnits(s,q,r)>0){
  const layer=fineSnowSurface(s,q,r),base=layer.ice||layer.deck!==null?layer.base:groundHeight(s,x,y);
  const support=s.snowDriftsVersion===1?packedSnowFooting(s,q,r,x,y,layer):layer.depth;
  if(z>base+1e-7&&z<=base+support+1e-7)return true;
 }
 if(volumetricTerrainActive(s))return volumetricDensity(s,x,y,z)>1e-7;
 if(!excavationRim(s,q,r))return z<=groundHeight(s,x,y);
 const top=row?.n??0;
 // Only the surface solid can use the sloped cap. Interior layers are
 // addressed by their own vertical coordinate, never by the shovel tip.
 const level=excavationLevel(s,q,r,z);
 if(level>=top)return z<=groundHeight(s,x,y)+1e-7;
 const floor=excavationVoidFloor(s,q,r,level);
 return floor==null||z<=floor+1e-7;
}
export function excavationFeet(s,p,x=p.x,y=p.y){
 const bare=groundHeight(s,x,y);
 const surface=s.fineSnowVersion===1&&!p.inside&&!p.fortWall&&!p.bridgeUnder?fineSnowStandingHeight(s,x,y):bare;
 const room=p.inside||p.fortWall||roadSurfaceHeight(s,x,y)!=null;
 if(room||!s.fineEarth)return surface;
 const [q,r]=terrainHex(x,y),[u,v]=terrainHex(p.x,p.y),row=s.fineEarth[hexKey(q,r)];
 const near=excavationRim(s,q,r)||excavationRim(s,u,v);
 if(!near&&!Number.isFinite(p.excavationZ))return surface;
 const old=Number.isFinite(p.excavationZ)?p.excavationZ:s.fineSnowVersion===1?fineSnowStandingHeight(s,p.x,p.y,Boolean(p.bridgeUnder)):groundHeight(s,p.x,p.y);
 const clear=h=>[.018,.10,.20,.30,.37].every(d=>!excavationSolid(s,x,y,h+d));
 // Small steps, but no stepping through overhead rock or teleporting
 // onto the roof. A new opening can drop a player onto its pit floor.
 if(surface<=old+.115&&surface>=old-.52&&clear(surface))return surface;
 if(volumetricTerrainActive(s)){
  const c=volumeContext(s);let best=null;
  for(let h=old+.115;h>=old-.52;h-=.025){
   if(c.density(x,y,h)>0&&c.density(x,y,h+.026)<=0){
    let a=h,b=h+.026;for(let i=0;i<8;i++){const k=(a+b)*.5;if(c.density(x,y,k)>0)a=k;else b=k;}
    if(clear(b)&&(!Number.isFinite(best)||Math.abs(b-old)<Math.abs(best-old)))best=b;
   }
  }return best;
 }
 if(!row?.cuts)return null;
 const top=row.n??0;
 let best=null;
 for(const id of Object.keys(row.cuts)){
  const level=Number(id);
  if(level>=top||row.cuts[level-1]===VOXEL_TENTHS)continue;
  const z=excavationVoidFloor(s,q,r,level);
  if(z==null)continue;
  if(z>old+.115||z<old-.52||!clear(z))continue;
  if(best===null||Math.abs(z-old)<Math.abs(best-old))best=z;
 }
 return best;
}

export const fineGeologyGen=(s,x,y)=>(atlasHere(s,x,y)?.gen??s.settlementGen??1);
const fineMemos=new WeakMap(),fineNature=new WeakMap(),karstCoarseMemo=new WeakMap();
function trimTerrainSamples(map,limit){
 if(map.size<=limit)return;
 let n=map.size-limit+Math.max(64,limit>>4);
 for(const k of map.keys()){map.delete(k);if(--n<=0)break;}
}
// Resource, road and building edits share mapRevision. They affect the
// composed bed, not the expensive seeded landscape below it. Keep that
// layer across those edits, but never across plate or atlas changes.
function fineNatureMemo(s){
 const geo=s.geology,atlas=s.atlas,stamp=(atlas??[]).map(a=>[a.seed,a.gen,a.dx,a.dy,a.l,a.t,a.r,a.b,a.west,a.north,a.east,a.south,a.geology?.version,a.geology?.revision,a.geology?.drift].join(':')).join('|');
 let m=fineNature.get(s);
 if(!m||m.geo!==geo||m.rev!==geo?.revision||m.drift!==geo?.drift||m.version!==geo?.version||
    m.atlas!==atlas||m.stamp!==stamp||m.seed!==s.seed||m.gen!==s.settlementGen){
  m={geo,rev:geo?.revision,drift:geo?.drift,version:geo?.version,atlas,stamp,seed:s.seed,gen:s.settlementGen,centers:new Map(),fine:new Map(),cart:new Map()};
  fineNature.set(s,m);
 }
 return m;
}
function fineNaturalSample(s,cache,key,x,y,limit){
 let value=cache.get(key);
 if(value===undefined){
  if(cache.size>=limit)trimTerrainSamples(cache,limit-1);
  value=strataNaturalHeight(s,x,y);cache.set(key,value);
 }
 return value;
}
function fineMemo(s){
 let m=fineMemos.get(s);const map=surfaceRevisionsFor(s).baseGround;
 if(!m||m.map!==map||m.geo!==s.geology?.revision||m.data!==s.fineEarth){
  m={map,geo:s.geology?.revision,data:s.fineEarth,base:new Map(),nature:fineNatureMemo(s),raw:new Map(),heights:new Map(),corners:new Map(),edited:new Set(),open:new Set()};
  const karstTiles=new Set();
  for(const id of Object.keys(s.fineEarth??{})){
   const edit=s.fineEarth[id];
   if(!edit.n&&!edit.grade&&!edit.magicGrade&&!edit.magicLift&&!edit.wardLift&&!edit.graveDepth&&!edit.magicMaterial&&!edit.magicTransient&&!edit.surfaceWear&&!edit.opened&&!edit.cuts&&!edit.fill&&!Object.keys(edit.layers??{}).length)continue;
   let center;
   if(edit.karst&&edit.opened){
    // Native cave banks remain stable through resource and actor updates.
    // Reuse their square hierarchy instead of converting every axial key
    // to coordinates on each new map revision.
    center=karstCoarseMemo.get(edit);
    if(!center||center.id!==id){center={id,...hexCenter(...id.split(',').map(Number),TERRAIN_HEX_RADIUS)};karstCoarseMemo.set(edit,center);}
    const tile=cellKey(Math.floor(center.x),Math.floor(center.y));
    if(karstTiles.has(tile))continue;
    karstTiles.add(tile);
   }
   const {x,y}=center??hexCenter(...id.split(',').map(Number),TERRAIN_HEX_RADIUS);
   for(let v=Math.floor(y)-1;v<=Math.floor(y)+1;v++)for(let u=Math.floor(x)-1;u<=Math.floor(x)+1;u++){
    const local=cellKey(u,v);m.edited.add(local);if(s.fineEarth[id].opened)m.open.add(local);
   }
  }
  fineMemos.set(s,m);
 }
 trimTerrainSamples(m.base,20000);trimTerrainSamples(m.raw,84000);
 trimTerrainSamples(m.heights,84000);trimTerrainSamples(m.corners,48000);
 return m;
}
function fineLegacyBed(s,m,x,y,natural=false){
 const i=Math.floor(x),j=Math.floor(y),u=x-i-.5,v=y-j-.5;
 const read=(a,b)=>{
  const key=cellKey(a,b);
  if(natural)return fineNaturalSample(s,m.nature.centers,key,a+.5,b+.5,24_000);
  let h=m.base.get(key);
  if(h===undefined){
   const bed=fineNaturalSample(s,m.nature.centers,key,a+.5,b+.5,24_000);
   h=legacyColumnHeight(s,a+.5,b+.5,bed);m.base.set(key,h);
  }
  return h;
 };
 const mid=read(i,j);
 if(Math.abs(u)+Math.abs(v)<1e-10)return mid;
 const corner=(a,b)=>(read(a,b)+read(a-1,b)+read(a,b-1)+read(a-1,b-1))*.25;
 if(Math.abs(u)>=Math.abs(v)){
  const side=i+Number(u>0);
  return blend(mid,blend(corner(side,j),corner(side,j+1),.5+v/(2*Math.abs(u))),Math.abs(u)*2);
 }
 const side=j+Number(v>0);
 return blend(mid,blend(corner(i,side),corner(i+1,side),.5+u/(2*Math.abs(v))),Math.abs(v)*2);
}
// Bound isolated tips without grading whole slopes. Two nearby columns
// supporting an elevation are enough to preserve a narrow ridge or channel.
export function supportedTerrainHeight(h,firstHigh,secondHigh,firstLow,secondLow,mean=h){
 const margin=.12;
 const high=Math.max(secondHigh+margin,firstHigh-.06),low=Math.min(secondLow-margin,firstLow+.06);
 // A graded slope or step has support on at least one side. Keep cells
 // between the adjacent extremes and soften only the unsupported overhang.
 const tip=h>firstHigh+margin?high:h<firstLow-margin?low:h;
 const bias=mean-h;
 // On steep, irregular shoulders, a small curvature blend takes the
 // serration off the edge. Flat areas and evenly sloped hills do not move,
 // and the fixed travel cap leaves a large multi-column cliff intact.
 const shoulder=Math.max(-.16,Math.min(.16,bias*.46))*
  terrainFade((firstHigh-firstLow-.13)/.30)*terrainFade((Math.abs(bias)-.009)/.065);
 if(tip===h)return h+shoulder;
 const excess=h-tip;
 const taper=terrainFade((Math.abs(h-(h>firstHigh?firstHigh:firstLow))-margin)/.12);
 const clip=(excess*.85-Math.sign(excess)*Math.min(.045,Math.abs(excess)*.12))*taper;
 return h+(Math.abs(clip)>Math.abs(shoulder)?-clip:shoulder);
}
function fineUneditedBed(s,q,r,m,k=hexKey(q,r)){
 let h=m.raw.get(k);if(h!==undefined)return h;
 const {x,y}=hexCenter(q,r,TERRAIN_HEX_RADIUS);
 h=fineLegacyBed(s,m,x,y)+(fineGeologyGen(s,x,y)>=7?fineNaturalSample(s,m.nature.fine,k,x,y,84_000)-fineLegacyBed(s,m,x,y,true):0);
 m.raw.set(k,h);return h;
}
function legacyFineColumnHeight(s,q,r,m=fineMemo(s)){
 const k=hexKey(q,r),cached=m.heights.get(k);if(cached!==undefined)return cached;
 const e=s.fineEarth?.[k],p=hexCenter(q,r,TERRAIN_HEX_RADIUS);
 let h=fineUneditedBed(s,q,r,m,k);
 // Do not use dug/filled columns as smoothing samples. Otherwise digging
 // a voxel could move its unedited neighbors or alter the intended depth.
 if((e?.smoothBase===true||e?.grade==null)&&fineGeologyGen(s,p.x,p.y)>=7&&Math.abs(h)>.14){
  let hi=-Infinity,hi2=-Infinity,lo=Infinity,lo2=Infinity,total=0;
  for(const [u,v] of neighbors){
   const a=fineUneditedBed(s,q+u,r+v,m);total+=a;
   if(a>=hi){hi2=hi;hi=a;}else if(a>hi2)hi2=a;
   if(a<=lo){lo2=lo;lo=a;}else if(a<lo2)lo2=a;
  }
  const softened=supportedTerrainHeight(h,hi,hi2,lo,lo2,total/6);
  // Keep the zero-height coastline datum stable.
  h=h>0?Math.max(.01,softened):Math.min(-.01,softened);
 }
 h+=((e?.n??0)-(e?.cuts?.[e.n]??0)/VOXEL_TENTHS)*FINE_LAYER+(e?.grade??0)+(e?.magicGrade??0)+(e?.magicLift??0)+(e?.wardLift??0)+(e?.graveDepth??0);
 m.heights.set(k,h);return h;
}
// Volumetric terrain lives in world-space Cartesian coordinates. The previous
// height edits remain supported as a compatibility input for existing jobs,
// hydrology and special abilities; they are not the mesh topology.
const volumeContexts=new WeakMap(),volumeEditBounds=new WeakMap(),volumeFeatureIndices=new WeakMap(),volumeOnlyMaps=new WeakMap();
 // Only changes made by the voxel step itself can be classified as
 // volume-only. An intervening legacy map revision invalidates the range.
 export function volumeOnlyMapSince(s,revision){
  const v=volumeOnlyMaps.get(s);return !!v&&v.to===s.mapRevision&&revision>=v.from&&revision<=v.to;
 }
export const volumetricTerrainActive=s=>s.volumetricTerrainVersion===1;
export function enableVolumetricTerrain(s){
 if(volumetricTerrainActive(s))return false;
 s.volumetricTerrainVersion=1;s.volumetricTerrain=createVoxelTerrainState();s.volumetricFeatures={};
 s.mapRevision=(s.mapRevision??0)+1;return true;
}
function volumeBounds(state){
 if(!state?.edits)return null;
 let m=volumeEditBounds.get(state);if(m?.revision===state.revision&&m.count===state.edits)return m.map;
 const map=new Map(),h=VOXEL_RESOLUTION;
 for(const id in state.cells){
  const [i,j,k]=id.split(',').map(Number);if(!Number.isFinite(i+j+k))continue;
  for(const a of [Math.floor((i-1)*h),Math.floor((i+1)*h)])for(const b of [Math.floor((j-1)*h),Math.floor((j+1)*h)]){
   const key=cellKey(a,b),prior=map.get(key);if(prior){prior[0]=Math.min(prior[0],k*h-h);prior[1]=Math.max(prior[1],k*h+h);}
   else map.set(key,[k*h-h,k*h+h]);
  }
 }
 volumeEditBounds.set(state,{revision:state.revision,count:state.edits,map});return map;
}
function volumeFeaturesAt(s,x,y){
 const source=s.volumetricFeatures;if(!source)return [];
 let memo=volumeFeatureIndices.get(s);
 if(memo?.source!==source||memo.revision!==(s.volumetricFeatureRevision??0)){
  const map=new Map();
  for(const f of Object.values(source)){
   for(let j=Math.floor((f.y-f.reach)/16);j<=Math.floor((f.y+f.reach)/16);j++)
    for(let i=Math.floor((f.x-f.reach)/16);i<=Math.floor((f.x+f.reach)/16);i++){
     const k=cellKey(i,j);let a=map.get(k);if(!a){a=[];map.set(k,a);}a.push(f);
    }
  }memo={source,revision:s.volumetricFeatureRevision??0,map};volumeFeatureIndices.set(s,memo);
 }return memo.map.get(cellKey(Math.floor(x/16),Math.floor(y/16)))??[];
}
const rimCrackBank=new WeakMap();
function nativeRim(f,t){
 const center=2.1*Math.sin(.13*t+f.bendPhase)*Math.sin(.14*t);
 const middle=Math.max(0,1-(t/Math.max(1,f.inner))**2);
 const fade=terrainFade((f.length-Math.abs(t))/9);
 // Independent continuous rock shoulders, not aligned to the hex axes.
 const rough=fade*(.65*Math.sin(t*.59+f.widthPhase)+.32*Math.sin(t*1.21-f.bendPhase)+.18*Math.sin(t*2.42+f.widthPhase));
 const wide=Math.max(2,2+middle*(f.widest-2)+(Math.abs(t)<f.inner?Math.sin(t*.23+f.widthPhase)*1.6:0)+rough);
 const branch=f.kind==='cavern'&&Math.abs(t-4)<9?6*(1-Math.abs(t-4)/9):0;
 return {center,wide,branch};
}
function rimPoint(f,t,side,out=0){
 const {center,wide,branch}=nativeRim(f,t),u=center+side*(wide+(side>0?branch:0)+out);
 return {x:f.x+f.ax*t+f.bx*u,y:f.y+f.ay*t+f.by*u};
}
function rimFissures(f){
 if(Array.isArray(f.cracks))return f.cracks;
 let old=rimCrackBank.get(f);if(old)return old;
 const seed=(Math.round(f.x*4096)^Math.round(f.y*4096))>>>0,rows=[];
 for(const side of [-1,1])for(let i=0;i<Math.ceil(f.length*2/8.2);i++){
  const roll=k=>hash(seed,i,side,9210+k);
  const t=-f.length+5.2+i*8.2+(roll(0)-.5)*3.2;
  if(Math.abs(t)>f.length-6||roll(1)<.18||f.kind!=='ravine'&&!f.refuge&&Math.abs(t)<f.inner-2)continue;
  rows.push({id:side+':'+i,t,side,length:3.1+roll(2)*3.8,width:.72+roll(3)*.45,depth:.29+roll(4)*.36,lean:(roll(5)-.5)*1.5,phase:roll(6)*Math.PI*2,fork:roll(7)>.38,loose:roll(8)>.28});
 }
 rimCrackBank.set(f,rows);return rows;
}
function crackSpine(row,out){
 return row.t+row.lean*Math.max(0,out)*.55+.52*Math.sin(out*.92+row.phase)-.52*Math.sin(row.phase);
}
function crackAt(f,t,lateral,extent){
 const side=lateral<0?-1:1,out=Math.abs(lateral)-extent;
 if(out<-.85||out>7.2)return null;
 let best=null;
 for(const q of rimFissures(f)){
  if(q.side!==side||Math.abs(t-q.t)>8.5||out>q.length)continue;
  const u=Math.max(0,out),fade=terrainFade((q.length-u)/1.55);
  const width=q.width*(.44+.56*fade),spine=crackSpine(q,out);
  let a=terrainFade(1-Math.abs(t-spine)/width)*fade;
  if(q.fork&&u>1.4){
   const branch=spine+(q.lean<0?-1:1)*(u-1.4)*.78;
   a=Math.max(a,.70*terrainFade(1-Math.abs(t-branch)/(width*.84))*fade*terrainFade((u-1.4)/.9));
  }
  const cut=q.depth*a;
  // Thin, genuinely unsupported rock lips occur only beside a loosened
  // fracture root, rather than along the entire ravine.
  const under=q.loose?Math.max(Math.abs(t-spine)-q.width*.95,out-1.15,-out-.55)*.5:Infinity;
  if((cut>.003||under<.12)&&(!best||cut>best.cut||under<best.under))best={cut,under,loose:q.loose,crack:q};
 }
 return best;
}
function nativeKarstProfile(f,x,y,natural){
 const dx=x-f.x,dy=y-f.y,det=f.ax*f.by-f.ay*f.bx;
 const t=(dx*f.by-dy*f.bx)/det,u=(f.ax*dy-f.ay*dx)/det;
 if(Math.abs(t)>f.length+.5)return null;
 const {center,wide,branch}=nativeRim(f,t);
 const lateral=u-center,extent=wide+(lateral>0?branch:0),edge=Math.abs(lateral)/Math.max(1,extent);
 const signed=(Math.abs(lateral)-extent)*.5,fracture=crackAt(f,t,lateral,extent);
 if(signed>=0&&!fracture)return null;
 const ramp=Math.min(1,Math.max(0,(f.length-Math.abs(t))/f.ramp)),slope=blend(f.left,f.right,(t+f.length)/(2*f.length));
 const baseFloor=blend(t<=0?f.left:f.right,f.refuge?Math.min(f.left,f.right)-f.depth:slope-f.depth,ramp);
 // Sloping broken shoulders and smaller intermittent rock shelves.
 const lip=terrainFade((1-edge)/.27)*terrainFade((f.length-Math.abs(t))/6);
 const shelf=.11*Math.sin(edge*19+t*.47+f.bendPhase)*terrainFade((edge-.54)/.27)*(1-terrainFade((edge-.91)/.10));
 const floor=blend(natural,Math.min(natural,baseFloor+.075*Math.sin(.63*t+f.bendPhase)*Math.cos(.53*u)+.035*Math.cos(t*1.61+u*.91)+shelf),lip);
 const broken=Math.min(floor,natural-(fracture?.cut??0));
 if(f.kind==='ravine'||signed>=0){
  // The rim profile is single-valued until a local undercut opens a real
  // void below the surface. The MC volume contains the roof and underside.
  const pocket=fracture?.under<0&&broken>baseFloor+.55?[fracture.under,Math.max(baseFloor+.10,broken-.80),broken-.13]:null;
  return {floor:broken,top:broken,void:pocket,fracture};
 }
 const coreRoof=terrainFade((f.inner-Math.abs(t)+1.4)/2.8);
 const roof=f.refuge?coreRoof*terrainFade((edge-.82)/.13):coreRoof;
 const interiorHeight=Math.max(.60,(f.kind==='cavern'?1.2:.82)-edge*.20+Math.sin(t*.25)*.12);
 const ceiling=blend(natural+.30,floor+interiorHeight,roof);
 const top=ceiling>=natural-.015?broken:Math.min(natural,natural-(fracture?.cut??0));
 return {floor,top,void:[signed,floor,ceiling],fracture};
}
// Three octaves of small continuous relief over the independent Cartesian
// terrain. World-space noise is deterministic and only sampled at voxel
// lattice points; preserve wet shorelines and intentionally worked land.
function terrainDetailNoise(seed,x,y,span,channel){
 const u=x/span,v=y/span,a=Math.floor(u),b=Math.floor(v),dx=terrainFade(u-a),dy=terrainFade(v-b);
 return blend(blend(hash(seed,a,b,channel),hash(seed,a+1,b,channel),dx),blend(hash(seed,a,b+1,channel),hash(seed,a+1,b+1,channel),dx),dy)*2-1;
}
// Stable natural heights survive local terrain edits. A new volume
// context normally followed a single worn footpath or excavation; retain
// the exact samples outside the changed input's conservative four-unit
// halo. No rounding or height approximation is used for pathfinding.
const VOLUME_SAMPLE_GROUP=4;
function volumeGroundChanges(s,old){
 const next=new Map(),touched=new Set();
 const fields=[...new Set([...groundBanks,...roadMaskBanks])];
 const touch=(field,id)=>{
  const at=id.indexOf(',');if(at<=0)return;
  let x=Number(id.slice(0,at)),y=Number(id.slice(at+1));if(!Number.isFinite(x+y))return;
  let extent=1;
  if(field==='fineEarth'){const p=hexCenter(x,y,TERRAIN_HEX_RADIUS);x=p.x;y=p.y;}
  else if(field==='earth'){x*=SIDE;y*=SIDE;extent=SIDE;}
  const size=VOLUME_SAMPLE_GROUP;
  for(let j=Math.floor((y-4)/size);j<=Math.floor((y+extent+4)/size);j++)
   for(let i=Math.floor((x-4)/size);i<=Math.floor((x+extent+4)/size);i++)touched.add(cellKey(i,j));
 };
 for(const field of fields)for(const id in s[field]){
  const v=s[field][id],key=field+'|'+id,signature=typeof v==='object'?JSON.stringify(v):v;
  next.set(key,signature);
  if(old&&old.get(key)!==signature)touch(field,id);
 }
 if(old)for(const key of old.keys())if(!next.has(key)){const i=key.indexOf('|');touch(key.slice(0,i),key.slice(i+1));}
 return {next,touched};
}
function invalidateVolumeSamples(c,touched){
 if(!touched.size)return;
 const banks=[[c.baseSamples,2],[c.deltaSamples,1],[c.detailSamples,4],[c.surfaceSamples,4],[c.detailMasks,1],[c.latticeColumns,4]];
 if(touched.size>80){for(const [bank] of banks)bank.clear();c.floatHeights.clear();return;}
 for(const id of touched){
  c.floatHeights.delete(id);
  const comma=id.indexOf(','),x=Number(id.slice(0,comma))*VOLUME_SAMPLE_GROUP,y=Number(id.slice(comma+1))*VOLUME_SAMPLE_GROUP;
  for(const [bank,scale] of banks){
   for(let j=y*scale;j<(y+VOLUME_SAMPLE_GROUP)*scale;j++)
    for(let i=x*scale;i<(x+VOLUME_SAMPLE_GROUP)*scale;i++)bank.delete(cellKey(i,j));
  }
 }
}
// The renderer runs a synchronous read batch. Reuse the exact physical
// context and repeated coordinate heights inside that batch only, without
// sharing stale estimates with simulation or authority. All edit stamps
// remain live in case a lazy visual query updates terrain metadata.
const volumeRenderScope=new WeakMap();
export function withVolumeRenderQueries(s,read){
 if(volumeRenderScope.has(s))return read();
 volumeRenderScope.set(s,{context:null});
 try{return read();}finally{volumeRenderScope.delete(s);}
}
function currentVolumeRenderScope(s){
 const q=volumeRenderScope.get(s);if(!q)return null;
 const revision=s.mapRevision??0,topology=roadTopology.get(s),state=s.volumetricTerrain,voxel=state?.revision,editCount=state?.edits,features=s.volumetricFeatures,featureRevision=s.volumetricFeatureRevision,geo=s.geology,g=geo?.revision,drift=geo?.drift;
 if(q.revision!==revision||q.topology!==topology||q.state!==state||q.voxel!==voxel||q.editCount!==editCount||q.features!==features||q.featureRevision!==featureRevision||q.geo!==geo||q.g!==g||q.drift!==drift){
  q.revision=revision;q.topology=topology;q.state=state;q.voxel=voxel;q.editCount=editCount;q.features=features;q.featureRevision=featureRevision;q.geo=geo;q.g=g;q.drift=drift;q.context=null;
 }
 return q;
}
function volumeContext(s){
 const q=currentVolumeRenderScope(s);
 if(!q)return volumeContextUnscoped(s);
 return q.context??=volumeContextUnscoped(s);
}
function volumeContextUnscoped(s){
 const revisions=surfaceRevisionsFor(s),g=revisions.baseGround,roadStamp=revisions.rs,revision=s.volumetricTerrain?.revision??0,featureRevision=s.volumetricFeatureRevision??0;
 let c=volumeContexts.get(s);if(c?.g===g&&c.roadStamp===roadStamp&&c.state===s.volumetricTerrain&&c.featureRevision===featureRevision&&c.features===s.volumetricFeatures){if(c.revision!==revision||c.editCount!==s.volumetricTerrain?.edits){c.revision=revision;c.editCount=s.volumetricTerrain?.edits;c.heightSamples.clear();c.clearTopPoints();}return c;}
 const m=fineMemo(s),nature=m.nature,state=s.volumetricTerrain;
 const contextKey=[s.seed,s.settlementGen,s.waterVolumeVersion,s.waterBodyVolume,s.waterPacking,s.directed,s.retribution].join('/');
 const reuse=c&&c.nature===nature&&c.contextKey===contextKey&&c.state===state&&c.featureRevision===featureRevision&&c.features===s.volumetricFeatures&&!s.atlas?.length&&c.edits;
 const edits=volumeGroundChanges(s,reuse?c.edits:null);
 if(reuse)invalidateVolumeSamples(c,edits.touched);
 let epochIdentity=reuse?c.epochIdentity:{},localEpochs=reuse?c.localEpochs:new Map(),localEpoch=reuse?c.localEpoch+Number(edits.touched.size>0):1;
 for(const id of edits.touched)localEpochs.set(id,localEpoch);
 if(localEpochs.size>32000){epochIdentity={};localEpochs=new Map();localEpoch=1;}
 const navStamps=new Map();
 const baseSamples=reuse?c.baseSamples:new Map(),deltaSamples=reuse?c.deltaSamples:new Map(),detailSamples=reuse?c.detailSamples:new Map(),heightSamples=new Map(),columnSamples=new Map(),nativeSamples=new Map(),surfaceSamples=reuse?c.surfaceSamples:new Map(),detailMasks=reuse?c.detailMasks:new Map(),latticeColumns=reuse?c.latticeColumns:new Map(),floatHeights=reuse?c.floatHeights:new Map();
 // Strata's underlying continuous terrain is sampled on a regular
 // Cartesian lattice. Existing coarse jobs add their original height
 // delta, smoothly interpolated across lattice cells rather than hex faces.
 const raw=(i,j)=>{
  const key=cellKey(i,j);let h=baseSamples.get(key);if(h!==undefined)return h;
  const x=i*.5,y=j*.5;
  const natural=fineNaturalSample(s,nature.cart,key,x,y,84000);
  const center=(u,v)=>{const k=cellKey(u,v);let n=deltaSamples.get(k);if(n!==undefined)return n;const nx=u+.5,ny=v+.5,bed=fineNaturalSample(s,nature.centers,k,nx,ny,24000);n=legacyColumnHeight(s,nx,ny,bed)-bed;if(deltaSamples.size>=24000)trimTerrainSamples(deltaSamples,23000);deltaSamples.set(k,n);return n;};
  const a=Math.floor(x-.5),b=Math.floor(y-.5),u=x-a-.5,v=y-b-.5;
  const delta=blend(blend(center(a,b),center(a+1,b),u),blend(center(a,b+1),center(a+1,b+1),u),v);
  // Compatibility bridge for existing digging/grading/ward operations.
  // Blend the signed changes with a compact smooth radial kernel; untouched
  // terrain is generated solely by the Cartesian field.
  let edit=0,weight=0;
  if(m.edited.has(cellKey(Math.floor(x),Math.floor(y)))){
   const [q,r]=terrainHex(x,y);
   for(const [a,b] of [[q,r],...neighbors.map(([u,v])=>[q+u,r+v])]){
    const pt=hexCenter(a,b,TERRAIN_HEX_RADIUS),d=Math.hypot(pt.x-x,pt.y-y),w=Math.max(0,1-d/.70)**2;
    const e=s.fineEarth?.[hexKey(a,b)];weight+=w;
    if(e)edit+=w*(((e.n??0)-(e.karstBaseN??0)-(e.cuts?.[e.n]??0)/VOXEL_TENTHS)*FINE_LAYER+(e.grade??0)-(e.karstBaseGrade??0)+(e.magicGrade??0)+(e.magicLift??0)+(e.wardLift??0)+(e.graveDepth??0));
   }
  }
  h=natural+delta+(weight?edit/weight:0);
  if(baseSamples.size>=64000)trimTerrainSamples(baseSamples,62000);baseSamples.set(key,h);return h;
 };
 const coarse=(x,y)=>{
  const i=Math.floor(x*2),j=Math.floor(y*2),u=x*2-i,v=y*2-j;
  return blend(blend(raw(i,j),raw(i+1,j),u),blend(raw(i,j+1),raw(i+1,j+1),u),v);
 };
 const detail=(i,j)=>{
  const key=cellKey(i,j);let h=detailSamples.get(key);if(h!==undefined)return h;
  const x=i*.25,y=j*.25,bed=coarse(x,y),u=Math.floor(x),v=Math.floor(y),id=cellKey(u,v);
  // Smooth, dry hills carry more texture; avoid changing the coast datum,
  // liquid beds, flattened foundations, or consciously graded roads.
  let strength=terrainFade((bed-.12)/.24)*(.045+.027*terrainFade((bed-.65)/1.0));
  let mask=detailMasks.get(id);
  if(mask===undefined&&strength){mask=[!!(s.terrainGrade?.[id]||s.tileEarth?.[id]||s.roads?.[id]||s.roadLines?.[id]||s.roadBridges?.[id]||s.footpaths?.[id]),waterTile(terrain(s,u,v))];if(detailMasks.size>=12000)trimTerrainSamples(detailMasks,11000);detailMasks.set(id,mask);}
  if(mask?.[0])strength*=.15;
  if(mask?.[1])strength*=.08;
  const [q,r]=terrainHex(x,y),row=s.fineEarth?.[hexKey(q,r)];if(row&&!row.karst&&(row.n||row.grade||row.roadLayers||row.wardLift||row.graveDepth))strength*=.15;
  h=bed+strength*(terrainDetailNoise(s.seed,x,y,1.6,9871)*.52+terrainDetailNoise(s.seed,x,y,.68,9872)*.33+terrainDetailNoise(s.seed,x,y,.31,9873)*.15);
  if(detailSamples.size>=68000)trimTerrainSamples(detailSamples,66000);detailSamples.set(key,h);return h;
 };
 const interpolation=reuse&&!edits.touched.size&&c.interpolation?c.interpolation:new Map();
 let interpolationCount=reuse&&!edits.touched.size&&c.interpolation?c.interpolationCount():0;
 let recentI,recentJ,recentCell;
 const underlying=(x,y)=>{
  const i=Math.floor(x*4),j=Math.floor(y*4),u=x*4-i,v=y*4-j;
  if(!u&&!v)return detail(i,j);
  let cell;
  if(i===recentI&&j===recentJ)cell=recentCell;
  else{
   let row=interpolation.get(j);
   cell=row?.get(i);
   if(!cell){
    if(interpolationCount>=32768){interpolation.clear();row=null;interpolationCount=0;}
    if(!row){row=new Map();interpolation.set(j,row);}
    cell=[detail(i,j),detail(i+1,j),detail(i,j+1),detail(i+1,j+1)];
    row.set(i,cell);interpolationCount++;
   }
   recentI=i;recentJ=j;recentCell=cell;
  }
  return blend(blend(cell[0],cell[1],u),blend(cell[2],cell[3],u),v);
 };
 let featureI,featureJ,featureRows;
 const localFeatures=(x,y)=>{
  const i=Math.floor(x/16),j=Math.floor(y/16);
  if(i!==featureI||j!==featureJ){featureI=i;featureJ=j;featureRows=volumeFeaturesAt(s,x,y);}
  return featureRows;
 };
 const nativeProfiles=(x,y,h)=>{
  const features=localFeatures(x,y);if(!features.length)return [];
  const key=x+','+y;let result=nativeSamples.get(key);if(result)return result;
  if(h===undefined)h=underlying(x,y);
  result=features.map(f=>nativeKarstProfile(f,x,y,h)).filter(Boolean);
  if(nativeSamples.size>=24000)trimTerrainSamples(nativeSamples,23000);nativeSamples.set(key,result);return result;
 };
 const height=(x,y)=>{
  // The MC and collision queries repeatedly address the same lattice
  // columns at different Z. Cache the composed physical surface once.
  const aligned=Number.isInteger(x*4)&&Number.isInteger(y*4);
  // Ordinary interpolated terrain needs only four immutable scalar samples;
  // the complex feature path retains the former exact-coordinate memo.
  if(!aligned&&!localFeatures(x,y).length)return underlying(x,y);
  const key=aligned?cellKey(x*4,y*4):x+','+y;
  let floats=null;
  if(!aligned){
   const group=cellKey(Math.floor(x/VOLUME_SAMPLE_GROUP),Math.floor(y/VOLUME_SAMPLE_GROUP));
   floats=floatHeights.get(group);
   if(!floats){if(floatHeights.size>=192)floatHeights.delete(floatHeights.keys().next().value);floatHeights.set(group,floats=new Map());}
  }
  const bank=aligned?surfaceSamples:floats,cached=bank.get(key);if(cached!==undefined)return cached;
  const h=underlying(x,y);let top=h;for(const f of nativeProfiles(x,y,h))top=Math.min(top,f.top);
  if(aligned&&bank.size>=68000)trimTerrainSamples(bank,66000);
  else if(!aligned&&bank.size>=768)trimTerrainSamples(bank,640);
  bank.set(key,top);
  return top;
 };
 // Project old excavation records to continuous capped volumes. Multiple
 // overlapping cavities union in the scalar field; roofs and undersides
 // survive. Cache each horizontal column so vertical meshing is inexpensive.
 const cavities=(x,y)=>{
  const id=x+','+y;if(columnSamples.has(id))return columnSamples.get(id);
  const features=volumeFeaturesAt(s,x,y);if(!features.length&&!m.open.has(cellKey(Math.floor(x),Math.floor(y)))){if(columnSamples.size>=40000)trimTerrainSamples(columnSamples,38000);columnSamples.set(id,null);return null;}
  const [q,r]=terrainHex(x,y),out=nativeProfiles(x,y).filter(f=>f.void).map(f=>f.void);
  for(const [a,b] of [[q,r],...neighbors.map(([u,v])=>[q+u,r+v])]){
   const row=s.fineEarth?.[hexKey(a,b)];if(!row?.cuts||row.karst&&s.volumetricFeatures?.[row.karst])continue;
   const p=hexCenter(a,b,TERRAIN_HEX_RADIUS),horizontal=Math.hypot(x-p.x,y-p.y)-.325;
   if(horizontal>.26)continue;
   const top=row.n??0,origin=legacyFineColumnHeight(s,a,b,m)-top*FINE_LAYER+(row.cuts[top]??0)*FINE_LAYER/VOXEL_TENTHS;
   const cuts=Object.keys(row.cuts).map(Number).sort((a,b)=>a-b);let start=null,end=null;
   const add=()=>{if(start!==null)out.push([horizontal,start,end]);};
   for(const k of cuts){const n=row.cuts[k];if(k>=top||n<=0||n!==VOXEL_TENTHS&&!row.fill?.[k])continue;
    const high=origin+k*FINE_LAYER,low=high-FINE_LAYER*n/VOXEL_TENTHS;
    if(start!==null&&low<=end+1e-7)end=high;else{add();start=low;end=high;}
   }add();
  }
  const result=out.length?out:null;if(columnSamples.size>=40000)trimTerrainSamples(columnSamples,38000);columnSamples.set(id,result);return result;
 };
 const base=(x,y,z)=>{
  // Cache the vertical column as a single record for exact lattice
  // sampling; arbitrary world queries still use continuous interpolation.
  const i=x*4,j=y*4;let column;
  if(Number.isInteger(i)&&Number.isInteger(j)){
   const key=cellKey(i,j);column=latticeColumns.get(key);
   if(!column){column={h:height(x,y),voids:cavities(x,y)};if(latticeColumns.size>=68000)trimTerrainSamples(latticeColumns,66000);latticeColumns.set(key,column);}
  }else column={h:height(x,y),voids:cavities(x,y)};
  let value=column.h-z;
  const voids=column.voids;if(voids)for(const [d,lo,hi] of voids)value=Math.min(value,Math.max(d,lo-z,z-hi));
  return value;
 };
 const density=(x,y,z)=>voxelDensity(state,base,x,y,z);
 const computeTop=(x,y)=>{
  const h=height(x,y),bounds=volumeBounds(state),box=bounds?.size?bounds.get(cellKey(Math.floor(x),Math.floor(y))):null;
  if(!box)return h;
  const k=x+','+y;let found=heightSamples.get(k);if(found!==undefined)return found;
  // Search the local edited vertical band, including deposits over the
  // original surface. Remote stationary terrain never runs a voxel scan.
  const lower=Math.min(h-.5,box[0]),upper=Math.max(h+.5,box[1]);
  found=voxelSurfaceHeight(state,base,x,y,(lower+upper)*.5,(upper-lower)*.5)??h;
  if(heightSamples.size>=16000)trimTerrainSamples(heightSamples,15000);heightSamples.set(k,found);return found;
 };
 // The same physical surface is queried repeatedly at exact road,
 // furniture, collision and actor coordinates. Cache actual numbers (no
 // rounding), not approximated terrain cells, within this context's
 // existing geometry stamps and voxel revision. Bound memory in motion.
 const topPoints=new Map();let topPointCount=0;
 const clearTopPoints=()=>{topPoints.clear();topPointCount=0;};
 const top=(x,y)=>{
  let row=topPoints.get(x);const prior=row?.get(y);if(prior!==undefined)return prior;
  const h=computeTop(x,y);
  if(topPointCount>=8192){clearTopPoints();row=null;}
  if(!row){row=new Map();topPoints.set(x,row);}
  row.set(y,h);topPointCount++;return h;
 };
 c={g,roadStamp,revision,editCount:state?.edits,featureRevision,features:s.volumetricFeatures,state,base,density,top,height,cavities,heightSamples,clearTopPoints,nature,contextKey,edits:edits.next,baseSamples,deltaSamples,detailSamples,surfaceSamples,detailMasks,latticeColumns,floatHeights,epochIdentity,localEpochs,localEpoch,navStamps,interpolation,interpolationCount:()=>interpolationCount};
 volumeContexts.set(s,c);return c;
}
export function volumetricDensity(s,x,y,z){return volumeContext(s).density(x,y,z);}
export function volumetricField(s){return volumeContext(s);}
export function volumetricHeight(s,x,y){return volumeContext(s).top(x,y);}
export function volumetricTileSamples(s,x,y){
 const c=volumeContext(s),h=VOXEL_RESOLUTION,grid=[];let lo=Infinity,hi=-Infinity,complex=false;
 const boxes=volumeBounds(c.state);
 for(let j=0;j<=4;j++)for(let i=0;i<=4;i++){
  const u=x+i*h,v=y+j*h,z=c.height(u,v);grid.push(z);lo=Math.min(lo,z);hi=Math.max(hi,z);
  for(const [,a,b] of c.cavities(u,v)??[]){complex=true;lo=Math.min(lo,a);hi=Math.max(hi,b);}
  const box=boxes?.get(cellKey(Math.floor(u),Math.floor(v)));if(box){complex=true;lo=Math.min(lo,box[0]);hi=Math.max(hi,box[1]);}
 }
 // The 0x0f/0xf0 cube case crosses only the four vertical edges. A
 // single-slab height-only tile can use its exact same case directly.
 const simple=!complex&&Math.floor(lo/h)===Math.floor(hi/h);
 return {grid,simple,bounds:[Math.floor((lo-h)/h)*h,Math.ceil((hi+h)/h)*h]};
}
export function volumetricBounds(s,x,y){return volumetricTileSamples(s,x,y).bounds;}
 // Render-only adaptive 2x2 patch. Refuse all nearby cavities, physical
 // edits and karst features. Canonical quarter-unit boundary vertices
 // remain unchanged; verify every interior lattice height against the
 // proposed fan before accepting it.
 export function volumetricSmoothPatch(s,x,y,tolerance=.025){
  const c=volumeContext(s),boxes=volumeBounds(c.state),n=8,grid=[];
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
   const u=x+i*.25,v=y+j*.25;
   if(volumeFeaturesAt(s,u,v).length||boxes?.has(cellKey(Math.floor(u),Math.floor(v)))||c.cavities(u,v))return null;
   const h=c.height(u,v);if(i&&Math.abs(h-grid[grid.length-1])>.16||j&&Math.abs(h-grid[grid.length-(n+1)])>.16)return null;
   grid.push(h);
  }
  const get=(i,j)=>grid[j*(n+1)+i],mid=get(4,4);
  const edge=(a,b)=>{const i=Math.floor(a),t=a-i;
   if(b===0)return blend(get(i,0),get(Math.min(n,i+1),0),t);
   if(b===1)return blend(get(n,i),get(n,Math.min(n,i+1)),t);
   if(b===2)return blend(get(i,n),get(Math.min(n,i+1),n),t);
   return blend(get(0,i),get(0,Math.min(n,i+1)),t);
  };
  for(let j=1;j<n;j++)for(let i=1;i<n;i++){
   const dx=i-4,dy=j-4,d=Math.max(Math.abs(dx),Math.abs(dy));if(!d)continue;
   const rz=Math.abs(dx)>=Math.abs(dy)?edge(4+dy*4/d,dx>0?1:3):edge(4+dx*4/d,dy>0?2:0);
   if(Math.abs(get(i,j)-blend(mid,rz,d/4))>tolerance)return null;
  }
  // Return the same ring winding as the canonical detailed tiles.
  const ring=[];for(let i=0;i<n;i++)ring.push([x+i*.25,y,get(i,0)]);
  for(let j=0;j<n;j++)ring.push([x+2,y+j*.25,get(n,j)]);
  for(let i=n;i>0;i--)ring.push([x+i*.25,y+2,get(i,n)]);
  for(let j=n;j>0;j--)ring.push([x,y+j*.25,get(0,j)]);
  return {ring,center:[x+1,y+1,mid]};
 }

export function volumetricMaterial(s,x,y,z){
 const c=volumeContext(s);
 const baselineMaterial=(u,v,w)=>{const [a,b]=terrainHex(u,v),depth=Math.max(0,Math.round((c.height(u,v)-w)/FINE_LAYER));
  return fineTerrainMaterial(s,a,b,depth);};
 return voxelMaterialAt(c.state,c.base,baselineMaterial,x,y,z);
}
export function impulseVolumetricTerrain(s,impulse,protectedAt){
 if(!volumetricTerrainActive(s))return 0;
 const state=s.volumetricTerrain??=createVoxelTerrainState(),c=volumeContext(s);
 return applyVoxelImpulse(state,c.base,impulse,(x,y,z)=>{
  const [q,r]=terrainHex(x,y),depth=Math.max(0,Math.round((c.height(x,y)-z)/FINE_LAYER));
  return fineTerrainMaterial(s,q,r,depth);
 },{protectedAt});
}
export function tickVolumetricRims(s,roles,protectedAt){
 if(!volumetricTerrainActive(s)||!realmOption(s,'voxelDynamics')||!s.volumetricTerrain||!s.volumetricFeatures||!Object.keys(s.volumetricFeatures).length)return 0;
 if((s.volumetricRimNext??0)>s.time||Object.keys(s.volumetricTerrain.active??{}).length>240)return 0;
 s.volumetricRimNext=s.time+.35;
 const active=roles.map(r=>s.players?.[r]).filter(p=>p&&!p.offline&&p.hp>0&&!p.ghost);
 if(!active.length)return 0;
 const state=s.volumetricTerrain,c=volumeContext(s),work=s.volumetricRimWork??={};
 const candidates=[],known=new Set();
 for(const p of active)for(const f of volumeFeaturesAt(s,p.x,p.y)){
  if(known.has(f.id))continue;known.add(f.id);
  const seen=work[f.id]??={};
  for(const crack of rimFissures(f)){
   if(!crack.loose||(seen[crack.id]??0)>=3)continue;
   const at=rimPoint(f,crack.t,crack.side,.4),gap=Math.min(...active.map(n=>Math.hypot(n.x-at.x,n.y-at.y)));
   if(gap<=21)candidates.push({f,crack,gap,seen});
  }
 }
 candidates.sort((a,b)=>a.gap-b.gap||a.f.id.localeCompare(b.f.id)||a.crack.id.localeCompare(b.crack.id));
 let count=0;
 for(const {f,crack,seen} of candidates.slice(0,1)){
  const samples=[],attempt=seen[crack.id]??0;
  // Spread each root over three deterministic passes. Generate only
  // physical lattice parcels and let the material support test decide.
  for(const step of [-.55,0,.55,1.1])for(const shift of [-.75,-.3,.2,.65]){
   const t=crackSpine(crack,step)+shift+(attempt-1)*.22,pt=rimPoint(f,t,crack.side,step),h=VOXEL_RESOLUTION;
   const x=Math.round(pt.x/h)*h,y=Math.round(pt.y/h)*h,top=c.top(x,y),z=Math.floor((top-1e-6)/h)*h;
   for(const dz of [0,-h])samples.push({x,y,z:z+dz});
  }
  seen[crack.id]=attempt+1;
  count+=awakenUnstableVoxels(state,c.base,samples,(x,y,z)=>{
   const [q,r]=terrainHex(x,y),depth=Math.max(0,Math.round((c.height(x,y)-z)/FINE_LAYER));return fineTerrainMaterial(s,q,r,depth);
  },{strength:1.65+crack.depth*3.2,budget:10,maxActive:240,maxProbes:64,protectedAt});
 }
 return count;
}
export function tickVolumetricTerrain(s,dt,protectedAt){
 if(!volumetricTerrainActive(s)||!s.volumetricTerrain||!Object.keys(s.volumetricTerrain.active??{}).length||!realmOption(s,'voxelDynamics'))return [];
 const state=s.volumetricTerrain,c=volumeContext(s),result=stepVoxelTerrain(state,c.base,dt,{budget:160,protectedAt});
 if(result.moved){
  const before=surfaceRevisions.get(s),oldMap=s.mapRevision??0;
  s.mapRevision=oldMap+1;
  const prior=volumeOnlyMaps.get(s);volumeOnlyMaps.set(s,{from:prior?.to===oldMap?prior.from:oldMap,to:s.mapRevision});
  if(before?.revision===oldMap&&before.geo===s.geology&&before.earth===s.fineEarth&&before.roads===s.roads&&before.bridges===s.roadBridges&&before.topology===roadTopology.get(s)){
   surfaceRevisions.set(s,{...before,revision:s.mapRevision,volumeRevision:state.revision,ground:{},road:{}});
  }
  markWaterChanged(s);
 }
 return result.changed??[];
}
export function fineColumnHeight(s,q,r,m=fineMemo(s)){
 if(!volumetricTerrainActive(s))return legacyFineColumnHeight(s,q,r,m);
 const p=hexCenter(q,r,TERRAIN_HEX_RADIUS);return volumetricHeight(s,p.x,p.y);
}
const fineCornerNeighbors=[[5,0],[0,1],[1,2],[2,3],[3,4],[4,5]];
export function fineCornerColumns(q,r,i){
 return [[q,r],...fineCornerNeighbors[i].map(j=>[q+neighbors[j][0],r+neighbors[j][1]])].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
}
export function fineHexSurface(s,q,r){
 const m=fineMemo(s),id=hexKey(q,r);
 if(volumetricTerrainActive(s)){const state=s.volumetricTerrain,revision=state?.revision??0,feature=s.volumetricFeatureRevision??0;
  if(m.volumeState!==state||m.volumeRevision!==revision||m.featureRevision!==feature){m.corners.clear();m.volumeState=state;m.volumeRevision=revision;m.featureRevision=feature;}}
 let row=m.corners.get(id);if(row)return row;
 const c=hexCenter(q,r,TERRAIN_HEX_RADIUS),z=fineColumnHeight(s,q,r,m);
 // Corner i borders exactly three hexagons; their shared height is
 // independent of which cell renders or queries that corner.
 row={...c,z,corners:hexCorners(q,r,TERRAIN_HEX_RADIUS).map((p,i)=>{
  if(volumetricTerrainActive(s))return {...p,z:volumetricHeight(s,p.x,p.y)};
  const ids=fineCornerColumns(q,r,i);
  const rows=s.fineEarth;
   if(rows&&ids.some(([u,v])=>{const row=rows[hexKey(u,v)];return row?.opened===true;}))return {...p,z};
   return {...p,z:ids.reduce((n,[u,v])=>n+fineColumnHeight(s,u,v,m),0)/3};
 })};
 m.corners.set(id,row);return row;
}
export function fineGroundHeight(s,x,y){
 if(volumetricTerrainActive(s))return volumetricHeight(s,x,y);
 const [q,r]=terrainHex(x,y),u=fineHexSurface(s,q,r),dx=x-u.x,dy=y-u.y;
 if(Math.abs(dx)+Math.abs(dy)<1e-10)return u.z;
 const turn=(Math.atan2(dy,dx)*3/Math.PI+.5+6)%6,i=Math.floor(turn);
 const a=u.corners[i],b=u.corners[(i+1)%6];
 const ax=a.x-u.x,ay=a.y-u.y,bx=b.x-u.x,by=b.y-u.y,det=ax*by-ay*bx;
 return u.z+(a.z-u.z)*(dx*by-dy*bx)/det+(b.z-u.z)*(dy*ax-dx*ay)/det;
}
export function fineTerrainActive(s,x,y){
 return (!!(s.settlementGen>=7||s.atlas?.length)&&fineGeologyGen(s,x,y)>=7)||!!s.fineEarth&&fineMemo(s).edited.has(cellKey(Math.floor(x),Math.floor(y)));
}
export function groundHeight(s,x,y){
 if(volumetricTerrainActive(s))return volumetricHeight(s,x,y);
 return fineTerrainActive(s,x,y)?fineGroundHeight(s,x,y):legacyColumnHeight(s,x,y);
}
// Class chasms are deliberately impassable during ground locomotion even
// though ordinary erosion/fissures allow a fall into lower terrain. A built
// bridge is a real traversal surface and may reconnect the two sides.
export function subclassChasmAt(s,x,y){
 if(!(s.subclassChasmCount>0)||!s.fineEarth)return false;
 const row=s.fineEarth[hexKey(...terrainHex(x,y))];
 return !!(row?.subclassChasm&&row.magicCut>=.8&&(row.magicGrade??0)<=-.8&&roadSurfaceHeight(s,x,y)==null);
}
export function fineTerrainMaterial(s,q,r,below=0){
 const column=s.fineEarth?.[hexKey(q,r)],cut=Math.max(0,Math.round((column?.magicCut??0)/FINE_LAYER));
 let base=fineSubstrateMaterial(s,q,r,below+cut);
 if(volumetricTerrainActive(s)&&s.volumetricTerrain?.edits){
  const point=hexCenter(q,r,TERRAIN_HEX_RADIUS),state=s.volumetricTerrain,h=VOXEL_RESOLUTION;
  if(volumeBounds(state)?.has(cellKey(Math.floor(point.x),Math.floor(point.y)))){
   const z=volumetricHeight(s,point.x,point.y)-below*FINE_LAYER-.04;
   const at=state.cells[Math.round(point.x/h)+','+Math.round(point.y/h)+','+Math.round(z/h)];
   if(at?.solid&&at.type&&at.type!=='air'){const v=BASIC_VOXELS[at.type]??GEOLOGY_VOXELS[at.type];if(v)base={...base,...v};}
  }
 }
 const material=column?.wardLift>.04?'stone':column?.magicTransient??column?.magicMaterial;
 if(below===0&&material){
  const magic={scorch:['scorch','#423334'],stone:['stone','#777982'],frost:['ice','#bbddeb'],glass:['glass','#8fc9d3']}[material];
  if(magic)return {...base,type:magic[0],ink:magic[1],substrate:base.type};
 }
 if(workedRoadLayer(column,(column?.n??0)-below))return {...base,type:'road',ink:WORKED_ROAD_INK,substrate:base.type};
 if(below===0&&column?.surfaceWear){
  const wear=column.surfaceWear,dye=wear==='scuffed'?'#a09576':wear==='charred'?'#52443a':wear==='silt'?'#75644f':null;
  if(dye)return {...base,surfaceWear:wear,surfaceWearDye:dye};
 }
 return base;
}
function fineSubstrateMaterial(s,q,r,below=0){
 const {x,y}=hexCenter(q,r,TERRAIN_HEX_RADIUS),key=hexKey(q,r),e=s.fineEarth?.[key],level=(e?.n??0)-below;
 const u=Math.floor(x),v=Math.floor(y),tile=cellKey(u,v),legacy=s.tileEarth?.[tile]??0;
 const placed=(e?.fill?.[level]>0?'dirt':e?.layers?.[level])??(level>=0?s.voxelStrata?.[tile]?.[legacy]:null);
 if(placed)return {type:placed,mineral:null,drop:placed,ink:placed==='stone'?'#777e7e':'#756044',depthKm:0};
 const location=realmLocalCoordinates(s,x,y),a=atlasHere(s,x,y),kind=terrain(s,u,v);
 const depth=Math.max(0,-level-legacy);
 if(fineGeologyGen(s,x,y)<7&&depth===0){
  const type=voxelType(s,u,v,legacy);
  return {type,mineral:null,drop:type,ink:type==='stone'?'#777e7e':'#756044',depthKm:0};
 }
 const value=terrainVoxel(a?.seed??s.seed,location.x??location[0]??x,location.y??location[1]??y,depth,
  {oceanic:kind==='ocean',bedrock:kind==='peak',cover:depth===0&&kind==='sand'?'sand':null});
 // Clay belongs to the natural riverbank, not lakes, puddles or arbitrary veins.
 const clayBank=kind!=='river'&&kind!=='ocean'&&depth<=3&&
  (depth===0||value.mineral==='clay')&&[[0,-1],[1,0],[0,1],[-1,0]].some(([dx,dy])=>terrain(s,u+dx,v+dy)==='river');
 // Fracture-hosted veins intersect the surface on exposed rock.
 if(!clayBank&&fineGeologyGen(s,x,y)>=11&&depth<=9&&kind!=='ocean'&&kind!=='river'&&kind!=='sand'){
  const seed=a?.seed??s.seed,X=location.x??location[0],Y=location.y??location[1];
  const p=crustMotion(seed,X,Y);
  const belt=terrainFade((p.shear+p.rise*.55+p.rift*.4-.14)/1.55);
  if(belt>.06){
   const seam=Math.abs(strataFractal(seed,X+.23*depth,Y-.11*depth,14,841,3));
   if(seam<.015+.055*belt&&(depth>1||kind==='peak'||kind==='hill'||strataFractal(seed,X,Y,5,844,3)>.15)){
    const ore=p.rift>p.rise?'copper':p.shear>1.15?'quartz':'iron';
    return {...GEOLOGY_VOXELS[ore],depthKm:voxelDepthKm(depth)};
   }
  }
 }
 const selected=clayBank?GEOLOGY_VOXELS.clay:value.mineral==='clay'?BASIC_VOXELS.stone:value;
 return {...selected,depthKm:voxelDepthKm(depth)};
}
// Values are derived for every queried voxel; only changes to the substrate
// are recorded. No dense underground array or per-frame property allocations.
export function fineVoxel(s,q,r,z=null,conditions={}){
 const surface=fineColumnHeight(s,q,r),top=s.fineEarth?.[hexKey(q,r)]?.n??0,v=fineTerrainMaterial(s,q,r,z===null?0:Math.max(0,top-excavationLevel(s,q,r,z)));
 const at=hexCenter(q,r,TERRAIN_HEX_RADIUS);
 const fill=z!==null?excavationWaterLevel(s,q,r,excavationLevel(s,q,r,z)):null;
 const pack=z!==null&&fineSnowUnits(s,q,r)>0?fineSnowSurface(s,q,r):null;
 const kind=pack&&z>pack.base&&z<=pack.top?(z<=pack.base+pack.packedDepth?'packedSnow':'snow'):z!==null&&!excavationSolid(s,at.x,at.y,z)?
  (conditions.cover??(fill!=null&&z<=fill?'water':null)??(z>surface&&s.fineWaterVersion===1?fineWaterCover(s,q,r,z):null)??'air'):v.type;
 return {type:kind,mineral:kind==='mineral'?v.mineral:null,
  ...voxelProperties(kind,{...conditions,mineral:v.mineral,depth:v.depthKm})};
}
// Corners are shared by the four adjacent diamond tiles. Water uses
// the same sill as the visible mesh rather than flowing through a ridge.
export function groundCornerHeight(s,x,y){
 return (groundHeight(s,x-.5,y-.5)+groundHeight(s,x+.5,y-.5)+groundHeight(s,x-.5,y+.5)+groundHeight(s,x+.5,y+.5))*.25;
}
// Use the same planar faces as stitched relief. Grade is symmetric so a
// canyon face is not a shortcut downhill. Bridges supply their own deck.
const gradeMemos=new WeakMap(),GRADE_LIMIT=.52;
function gradeSampler(s){
 let m=gradeMemos.get(s);
 const revisions=surfaceRevisionsFor(s),rev=revisions.ground;
 if(!m||m.rev!==rev||m.road!==revisions.road||m.geology!==s.geology||m.geologyRevision!==s.geology?.revision||m.atlas!==s.atlas){
  m={rev,road:revisions.road,volume:volumetricTerrainActive(s)?volumeContext(s):null,geology:s.geology,geologyRevision:s.geology?.revision,atlas:s.atlas,centers:new Map(),corners:new Map()};
  gradeMemos.set(s,m);
 }
 if(m.centers.size>8192){m.centers.clear();m.corners.clear();}
 return m;
}
function gradeCenter(s,m,x,y){
 const k=cellKey(x,y);let z=m.centers.get(k);
 if(z===undefined){z=groundHeight(s,x+.5,y+.5);m.centers.set(k,z);}
 return z;
}
function gradeCorner(s,m,x,y){
 const k=cellKey(x,y);let z=m.corners.get(k);
 if(z===undefined){
  z=(gradeCenter(s,m,x-1,y-1)+gradeCenter(s,m,x,y-1)+gradeCenter(s,m,x-1,y)+gradeCenter(s,m,x,y))/4;
  m.corners.set(k,z);
 }
 return z;
}
const gradeLerp=(a,b,f)=>a+(b-a)*f;
function gradeGround(s,m,x,y){
 if(m.volume)return m.volume.top(x,y);
 if(fineTerrainActive(s,x,y))return fineGroundHeight(s,x,y);
 const a=Math.floor(x),b=Math.floor(y),u=x-a-.5,v=y-b-.5;
 const center=gradeCenter(s,m,a,b);
 if(Math.abs(u)+Math.abs(v)<1e-8)return center;
 if(Math.abs(u)>=Math.abs(v)){
  const edge=a+Number(u>0);
  return gradeLerp(center,gradeLerp(gradeCorner(s,m,edge,b),gradeCorner(s,m,edge,b+1),.5+v/(2*Math.abs(u))),2*Math.abs(u));
 }
 const edge=b+Number(v>0);
 return gradeLerp(center,gradeLerp(gradeCorner(s,m,a,edge),gradeCorner(s,m,a+1,edge),.5+u/(2*Math.abs(v))),2*Math.abs(v));
}
// Excavated natural ramps have sub-tenth steps, like the player's own
// hand-dug staircase. Allow one ordinary .1 layer of step height for feet,
// not whole cliffs or a shortcut through the solid roof of a gallery.
function karstRampStep(s,x,y,u,v,delta){
 if(!s.fineEarth||delta>.113)return false;
 const a=s.fineEarth[hexKey(...terrainHex(x,y))],b=s.fineEarth[hexKey(...terrainHex(u,v))];
 if(!a?.karst&&!b?.karst||a?.karstPart==='gallery'||b?.karstPart==='gallery'||a?.karst&&b?.karst&&a.karst!==b.karst)return false;
 return !!(a?.karstPart||b?.karstPart);
}
export function gradeAllows(s,x,y,u,v,observation=null){
 if(!s.retribution)return true;
 const dx=u-x,dy=v-y,l=Math.hypot(dx,dy);if(l<1e-7)return true;
 if(l>2.5)return false;
 const memo=gradeSampler(s),n=Math.ceil(l/.13),bridgeProbe=observation??{};
 let prev=roadBridgeSurface(s,x,y,bridgeProbe),earth=gradeGround(s,memo,x,y),h=Math.max(prev?.height??-Infinity,earth);
 let onRamp=!!prev&&prev.height>=earth-1e-6,lastX=x,lastY=y;
 for(let i=1;i<=n;i++){
  const a=x+dx*i/n,b=y+dy*i/n,bridge=roadBridgeSurface(s,a,b,bridgeProbe),ground=gradeGround(s,memo,a,b),z=Math.max(bridge?.height??-Infinity,ground);
  const ramp=!!bridge&&bridge.height>=ground-1e-6;
  if(Math.abs(z-h)>GRADE_LIMIT*l/n+1e-6&&!(onRamp&&ramp&&prev.graded&&bridge.graded&&prev.span&&prev.span===bridge.span)&&
     !(!ramp&&!onRamp&&karstRampStep(s,lastX,lastY,a,b,Math.abs(z-h))))return false;
  h=z;prev=bridge;onRamp=ramp;lastX=a;lastY=b;
 }
 return true;
}
// Foot traffic has a separate passage below a raised deck. Approaching
// from a road landing still uses the ordinary deck, and actors already
// on it cannot step off a high edge by switching to the ground layer.
export function npcBridgeStep(s,x,y,u,v,under=false,observation=null){
 if(!s.retribution)return 0;
 if(!under&&gradeAllows(s,x,y,u,v,observation))return 0;
 // Adjacent points of one synchronous stride can share candidate geometry, not the footprint test.
 const bridgeProbe=observation??{},start=roadBridgeSurface(s,x,y,bridgeProbe);
 if(under&&!start&&gradeAllows(s,x,y,u,v,bridgeProbe))return 0;
 const len=Math.hypot(u-x,v-y);
 if(len>2.5)return -1;
 const memo=gradeSampler(s);
 if(!under&&start)return -1;
 const n=Math.max(1,Math.ceil(len/.13)),clearance=1.05/(s.geology?.version===1?3.55:2);
 let h=gradeGround(s,memo,x,y),hadCover=!!start,last=null;
 for(let i=1;i<=n;i++){
  const a=x+(u-x)*i/n,b=y+(v-y)*i/n,z=gradeGround(s,memo,a,b);
  if(Math.abs(z-h)>GRADE_LIMIT*len/n+1e-6)return -1;
  last=roadBridgeSurface(s,a,b,bridgeProbe);
  if(last){
   if(last.height-z<clearance)return -1;
   hadCover=true;
  }
  h=z;
 }
 return hadCover?(last?1:0):-1;
}
// A* revisits the same adjacent tile-center edge for many different
// citizens. Only the terrain/deck result is shared. Actor permissions,
// obstacles and actual movement are evaluated live for each actor.
const centerEdgeMemos=new WeakMap(),dryCenterMemos=new WeakMap();
function navigationLocalEpoch(c,x,y){
 const u=Math.floor(x/VOLUME_SAMPLE_GROUP),v=Math.floor(y/VOLUME_SAMPLE_GROUP),id=cellKey(u,v),old=c.navStamps.get(id);
 if(old!==undefined)return old;
 // Include adjacent groups as well as the four-unit change halo, to
 // cover the entire edge, tree-free land and all possible bridge probes.
 let stamp=0;
 for(let j=v-1;j<=v+1;j++)for(let i=u-1;i<=u+1;i++)stamp=Math.max(stamp,c.localEpochs.get(cellKey(i,j))??0);
 c.navStamps.set(id,stamp);return stamp;
}
export function navigationCenterStep(s,x,y,u,v,foot,under=false){
 const dir=(u-x+1)*3+(v-y+1),revisions=surfaceRevisionsFor(s),revision=revisions.road,g=s.geology?.revision;
 let memo=centerEdgeMemos.get(s);
 const topology=roadTopology.get(s);
 if(!memo||memo.revision!==revision||memo.geo!==g||memo.atlas!==s.atlas||memo.earth!==s.fineEarth||
    memo.bridges!==s.roadBridges||memo.roads!==s.roads||memo.topology!==topology||memo.geology!==s.geology){
  const volume=volumetricTerrainActive(s)&&revisions.rs!==null&&!s.atlas?.length?volumeContext(s):null;
  let dry=volume?dryCenterMemos.get(s):null;
  if(volume&&(!dry||dry.identity!==volume.epochIdentity||dry.volumeRevision!==volume.revision||dry.roadStamp!==revisions.rs||dry.topology!==topology)){
   dry={identity:volume.epochIdentity,volumeRevision:volume.revision,roadStamp:revisions.rs,topology,edges:new Map()};dryCenterMemos.set(s,dry);
  }
  memo={revision,geo:g,atlas:s.atlas,earth:s.fineEarth,bridges:s.roadBridges,roads:s.roads,topology,geology:s.geology,edges:new Map(),volume,dry};
  centerEdgeMemos.set(s,memo);
 }
 const key=cellKey(x,y)+'/'+(dir*3+(foot?(under?2:1):0));
 let value=memo.edges.get(key);
 if(value===undefined){
  const dry=!under&&memo.dry,stamp=dry?navigationLocalEpoch(memo.volume,x,y):null,saved=dry?dry.edges.get(key):null;
  if(saved?.stamp===stamp)value=saved.value;
  else{
   const probe=dry?{}:null;
   value=foot?npcBridgeStep(s,x+.5,y+.5,u+.5,v+.5,under,probe):gradeAllows(s,x+.5,y+.5,u+.5,v+.5,probe)?0:-1;
   if(dry&&!probe.hasBridge){
    if(dry.edges.size>=65536)trimTerrainSamples(dry.edges,60000);
    dry.edges.set(key,{stamp,value});
   }
  }
  if(memo.edges.size>=65536)trimTerrainSamples(memo.edges,60000);
  memo.edges.set(key,value);
 }
 return value;
}
export const FOUNDATION_GRADE=.15;
export function roadGroundGrade(s,a,b,width){
 const m=gradeSampler(s),dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
 if(length<1e-8)return true;
 const count=Math.max(1,Math.ceil(length/.12)),step=length/count,half=width*.5;
 const ux=-dy/length*half,uy=dx/length*half;
 let previous=null;
 for(let i=0;i<=count;i++){
  const x=a.x+dx*i/count,y=a.y+dy*i/count;
  const heights=[-1,0,1].map(k=>gradeGround(s,m,x+ux*k,y+uy*k));
  if(Math.max(...heights)-Math.min(...heights)>width*.46+.004||
     previous&&heights.some((z,j)=>Math.abs(z-previous[j])>step*.46+.004))return false;
  previous=heights;
 }
 return true;
}
export function foundationTiles(x,y,reach){
 const tiles=[];
 for(let j=Math.floor(y-reach);j<=Math.floor(y+reach);j++)for(let i=Math.floor(x-reach);i<=Math.floor(x+reach);i++){
  const dx=x-Math.max(i,Math.min(i+1,x)),dy=y-Math.max(j,Math.min(j+1,y));
  if(dx*dx+dy*dy<=reach*reach+1e-9)tiles.push({x:i,y:j});
 }
 return tiles;
}
// A yes/no survey does not need a tile list or the exact range once
// it has already exceeded the tolerance. Check the same coarse and axial
// samples as the full building survey, with the same cutoff.
const foundationMemos=new WeakMap();
export function foundationIsFlat(s,x,y,r){
 const reach=r+.3,limit=realmOption(s,'foundationTilt')+1e-9,m=fineMemo(s);
 let cached=foundationMemos.get(s);
 if(cached?.m!==m){cached={m,center:new Map()};foundationMemos.set(s,cached);}
 if(cached.center.size>12000)cached.center.clear();
 const axial=fineTerrainActive(s,x,y),edited=axial||!s.fineEarth?null:m.edited;
 let low=Infinity,high=-Infinity,hasFine=axial;
 for(let j=Math.floor(y-reach);j<=Math.floor(y+reach);j++)for(let i=Math.floor(x-reach);i<=Math.floor(x+reach);i++){
  if(Math.hypot(i+.5-x,j+.5-y)>reach)continue;
  const key=cellKey(i,j);let z=cached.center.get(key);
  if(z===undefined){z=groundHeight(s,i+.5,j+.5);cached.center.set(key,z);}
  low=Math.min(low,z);high=Math.max(high,z);
  if(high-low>limit)return false;
  if(edited?.has(cellKey(i,j)))hasFine=true;
 }
 if(!Number.isFinite(high))return false;
 if(hasFine)for(const t of hexCentersInRadius(x,y,reach,TERRAIN_HEX_RADIUS)){
  const z=fineColumnHeight(s,t.q,t.r,m);
  low=Math.min(low,z);high=Math.max(high,z);
  if(high-low>limit)return false;
 }
 return true;
}
export function foundationFootprint(s,x,y,r,exact=false){
 let low=Infinity,high=-Infinity;
 const tiles=[],reach=exact?r*1.09+.05:r+.3;
 for(let j=Math.floor(y-reach);j<=Math.floor(y+reach);j++)for(let i=Math.floor(x-reach);i<=Math.floor(x+reach);i++){
  const dx=exact?x-Math.max(i,Math.min(i+1,x)):i+.5-x,dy=exact?y-Math.max(j,Math.min(j+1,y)):j+.5-y;
  if(Math.hypot(dx,dy)>(exact?r*1.09+.05:reach))continue;
  const height=groundHeight(s,i+.5,j+.5);
  tiles.push({x:i,y:j,height});low=Math.min(low,height);high=Math.max(high,height);
 }
 if(fineTerrainActive(s,x,y)||s.fineEarth&&tiles.some(t=>fineMemo(s).edited.has(cellKey(t.x,t.y)))){
  for(const t of hexCentersInRadius(x,y,reach,TERRAIN_HEX_RADIUS)){
   const h=fineColumnHeight(s,t.q,t.r);low=Math.min(low,h);high=Math.max(high,h);
  }
 }
 const range=tiles.length?high-low:Infinity;
 const tolerance=realmOption(s,'foundationTilt');
 return {tiles,range,tolerance,flat:range<=tolerance+1e-9};
}
// Only the generated sea and its immediate shore are tide-fed. A low
// inland excavation is not connected to the ocean just because of its height.
export function tidalCell(s,x,y,kind=terrain(s,x,y)){
 return kind==='ocean'||kind==='sand'&&[[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>terrain(s,x+u,y+v)==='ocean');
}
export function marineWaterAt(s,x,y,kind=terrain(s,x,y),bed){
 if(kind!=='ocean'&&kind!=='sand')return false;
 const tide=tideLevel(s);if((bed??groundHeight(s,x+.5,y+.5))>=tide)return false;
 if(kind==='ocean')return true; // mapped open sea
 // The tide can only enter a beach over a real open edge. A dike or
 // raised sill does not create new salt water behind it.
 for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]]){
  const u=x+dx,v=y+dy;
  if(terrain(s,u,v)!=='ocean'||groundHeight(s,u+.5,v+.5)>=tide||
     wallBlocks(s,(x+u)/2+.5,(y+v)/2+.5))continue;
  const a=x+(dx>0?1:0),b=y+(dy>0?1:0);
  if(Math.min(groundCornerHeight(s,a,b),groundCornerHeight(s,a+Math.abs(dy),b+Math.abs(dx)))<tide)return true;
 }
 return false;
}
export function waterCapacity(s,x,y){
 const multiple=s.waterBodyVolume===2?2:1;
 const t=terrain(s,x,y),bed=t==='ocean'||t==='sand'?groundHeight(s,x+.5,y+.5):undefined;
 if(marineWaterAt(s,x,y,t,bed))return t==='ocean'?Math.ceil((tideLevel(s)-bed)*65):7*multiple;
 if(resourceAt(s,x,y)==='spring'&&!resourceSetback(s,x,y))
  return s.resourceRich===1&&s.waterFeeds?richerNodeCapacity(21,realmLocalCoordinates(s,...(resourceNaturalPoint(s,x,y)??[x,y]))):21;
 // Surveyed estuary water is finite river water on a coastal sand bed.
 if(t==='sand'&&s.waterFeeds?.[cellKey(x,y)]>0)return (s.riverBeds?.[cellKey(x,y)]?(s.waterVolumeVersion===1?4:3):2)*multiple;
 return t==='river'?(s.waterVolumeVersion===1?42:35)*multiple:0;
}
// Only mapped water and its estuary are a waterway. Loose or stored
// inland water can cover the ground but does not turn it into a channel.
export function mappedWaterway(s,x,y,kind=terrain(s,x,y)){
 return waterTile(kind)||kind==='sand'&&!!s.riverBeds?.[cellKey(x,y)];
}
export function wetPlacementTile(s,x,y){
 x=Math.floor(x);y=Math.floor(y);
 const t=terrain(s,x,y);
 return mappedWaterway(s,x,y,t)||t==='sand'&&tidalCell(s,x,y,t)&&groundHeight(s,x+.5,y+.5)<.10*realmOption(s,'tideStrength');
}
export function plantWaterAt(s,x,y){
 if(wetPlacementTile(s,x,y))return true;
 if(s.fineSoilVersion===1)return soilWaterlogged(s,x,y)||fineWaterCell(s,...terrainHex(x,y)).mass>0;
 return looseWaterAt(s,x,y)>0||(s.waterFeeds?.[cellKey(Math.floor(x),Math.floor(y))]??0)>0;
}
// Protect real channels and tidal shores before a survey, not puddles on land.
export function foundationWaterAt(s,x,y){
 x=Math.floor(x);y=Math.floor(y);
 const kind=terrain(s,x,y);
 if(kind==='ocean')return 'mapped ocean';
 if(mappedWaterway(s,x,y,kind))return 'a mapped river channel';
 return wetPlacementTile(s,x,y)?'tidal shore':null;
}
export function wetPlacementFootprint(s,x,y,r){
 for(let v=Math.floor(y-r);v<=Math.floor(y+r);v++)for(let u=Math.floor(x-r);u<=Math.floor(x+r);u++){
  const a=x-Math.max(u,Math.min(u+1,x)),b=y-Math.max(v,Math.min(v+1,y));
  if(a*a+b*b<r*r+1e-9&&wetPlacementTile(s,u,v))return true;
 }
 return false;
}
export function surfaceAt(s,x,y){
 const t=terrain(s,x,y);
 if(t==='river')return !s.waterFeeds||waterAt(s,x,y)>0?'river':'sand';
 if(marineWaterAt(s,x,y,t))return 'ocean';
 return t==='ocean'?'sand':t;
}
// The large reference reserve bounds withdrawal without tying the small-scale
// voxel simulation to a global sea-level calculation.
export const OCEAN_REFERENCE_UNITS=20_000_000;
export function oceanWaterAvailable(s){
 const state=s.waterCycle;
 if(!state)return Number.isSafeInteger(s.oceanStock)?Math.max(0,s.oceanStock):0;
 return Math.max(0,(s.waterVolumeVersion===1?24_000_000:OCEAN_REFERENCE_UNITS)*(s.waterBodyVolume===2?2:1)-(state.taken-state.returned));
}
export function drawOceanWater(s,n){
 if(!Number.isSafeInteger(n)||n<1||n>oceanWaterAvailable(s))return false;
 s.waterCycle.taken+=n;return true;
}
export function nativeWaterAt(s,x,y){
 const tile=cellKey(x,y);
 if(s.waterFeeds){
  if(marineWaterAt(s,x,y))return Math.min(waterCapacity(s,x,y),oceanWaterAvailable(s));
  const remaining=s.waterFeeds[tile]??0;
  return remaining>0?Math.min(remaining,waterCapacity(s,x,y)):0;
 }
 const capacity=waterCapacity(s,x,y);
 return Math.min(capacity,Math.max(0,capacity-(s.waters?.[tile]?.used??0)));
}
export function consumeNativeWater(s,x,y,n){
 if(!Number.isInteger(n)||n<1||nativeWaterAt(s,x,y)<n)return false;
 const tile=cellKey(x,y),marine=marineWaterAt(s,x,y);
 if(s.waterCycle&&marine){if(!drawOceanWater(s,n))return false;}
 else if(s.waterFeeds&&!marine)s.waterFeeds[tile]-=n;
 else ((s.waters??={})[tile]??={used:0}).used+=n;
 markWaterChanged(s);return true;
}
export function returnOceanWater(s,n){
 if(!s.waterCycle||!Number.isSafeInteger(n)||n<1)return false;
 s.waterCycle.returned+=n;return true;
}
export const VOXEL_HEIGHT=.1; // Solid earthwork, not a liquid quantity.
export const MOBILE_WATER_LIMIT=100;
export const mobileColumnLimit=s=>s.waterBodyVolume===2?2*MOBILE_WATER_LIMIT:MOBILE_WATER_LIMIT;
// Stock and harvest quantities do not change when a packet gets shorter.
// New realms and migrated saves fit 80 packets in a height unit.
export const waterUnitHeight=s=>s.waterPacking===80?.0125:s.waterPacking===40?.025:s.deepRiverVersion===2?.05:VOXEL_HEIGHT;
export const mobileWaterDepth=(s,x,y)=>looseWaterAt(s,x,y)*waterUnitHeight(s);
export const looseWaterAt=(s,x,y)=>(s.voxelWater?.[cellKey(Math.floor(x),Math.floor(y))]??0)+(s.fineWaterVersion===1?fineWaterCoarseMass(s,x,y)/FINE_WATER_BUCKET:0);
// Render and route from the same finite fresh-water surface. Sea level
// remains a tidal plane and is not raised by a bucket entering the coast.
export function waterSurfaceLevel(s,x,y,bed=groundHeight(s,x+.5,y+.5),kind=terrain(s,x,y),marine=marineWaterAt(s,x,y,kind,bed)){
 if(marine)return tideLevel(s);
 const mobile=mobileWaterDepth(s,x,y);
 const stored=s.waterFeeds?.[cellKey(x,y)]??0;
 const native=s.waterFeeds?(stored>0?Math.min(stored,waterCapacity(s,x,y)):0):nativeWaterAt(s,x,y);
 const unit=waterUnitHeight(s),rise=native*unit;
 const depth=mobile+(s.riverBeds?.[cellKey(x,y)]?rise:Math.min((kind==='river'?2.4:1.9)*unit,rise));
 return depth>0?bed+depth:null;
}
export function markWaterChanged(s){s.waterRevision=(s.waterRevision??0)+1;}
export function waterAt(s,x,y){return nativeWaterAt(s,x,y)+looseWaterAt(s,x,y)-(s.fineWaterVersion===1?fineWaterFrozenCoarseMass(s,x,y)/FINE_WATER_BUCKET:0);}
// Display the same discrete stock that the gather action debits. Surface
// height can vary with the bed, current and tides independently of that stock.
export function waterHarvestInfo(s,x,y){
 x=Math.floor(x);y=Math.floor(y);
 const draws=Math.max(0,Math.floor(waterAt(s,x,y))),kind=terrain(s,x,y);
 const type=marineWaterAt(s,x,y,kind)?'sea':kind==='river'?'river':nodeAt(s,x,y)==='spring'?'spring':'pool';
 return {type,draws,amount:draws/10,drawSize:VOXEL_HEIGHT};
}
export function voxelType(s,x,y,level=s.tileEarth?.[cellKey(x,y)]??0){
 const edited=s.voxelStrata?.[cellKey(x,y)]?.[level];
 if(edited)return edited;
 const kind=terrain(s,x,y);
 if(kind==='peak'||kind==='hill'&&level<=-3||level<=-13)return 'stone';
 return 'dirt';
}
const plateCells=new Map();
function plateCandidates(seed,cx,cy,gen){
 const key=gen+'/'+seed+':'+cellKey(cx,cy);
 let found=plateCells.get(key);if(found)return found;
 const list=[],span=12;
 for(let j=cy-1;j<=cy+1;j++)for(let i=cx-1;i<=cx+1;i++){
  if(gen>=4){
   const x=(i+.5+(perlinField(seed,i,j,2.4,208)-.5)*.91)*span;
   const y=(j+.5+(perlinField(seed,i,j,2.5,209)-.5)*.91)*span;
   const angle=perlinField(seed,i,j,2.9,210)*4*Math.PI;
   const speed=.70+perlinField(seed,i,j,3.6,211)*.56;
   list.push({id:cellKey(i,j),x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed});
  }else{
   const x=(i+.2+hash(seed,i,j,208)*.6)*span,y=(j+.2+hash(seed,i,j,209)*.6)*span,angle=hash(seed,i,j,210)*Math.PI*2;
   list.push({id:cellKey(i,j),x,y,vx:Math.cos(angle),vy:Math.sin(angle)});
  }
 }
 if(plateCells.size>=160)plateCells.delete(plateCells.keys().next().value);
 plateCells.set(key,list);return list;
}
export function plateField(seed,x,y,gen=1){
 if(typeof seed==='object'){
  const a=atlasHere(seed,x*SIDE,y*SIDE);
  if(a){
   if(atlasDepth(a,x*SIDE,y*SIDE)<ATLAS_COAST)return {plate:a.id+':sea',border:12,stress:0};
   const q=plateField(a.seed,x-a.dx/SIDE,y-a.dy/SIDE,a.gen??1);
   return {...q,plate:a.id+':'+q.plate,neighbor:a.id+':'+q.neighbor};
  }
  gen=seed.settlementGen??1;seed=seed.seed;
 }
 // Warp the plate boundary continuously; the rigid plate keeps one drift
 // vector everywhere inside its boundary rather than tearing at tiles.
 const ux=gen>=7?x+2.7*strataFractal(seed,x,y,7.2,214,4):gen>=4?x+3.35*(perlinField(seed,x,y,7.2,214)-.5):x;
 const uy=gen>=7?y+2.7*strataFractal(seed,x,y,7.4,215,4):gen>=4?y+3.35*(perlinField(seed,x,y,7.4,215)-.5):y;
 let first=null,second=null,a=Infinity,b=Infinity;
 for(const p of plateCandidates(seed,Math.floor(ux/12),Math.floor(uy/12),gen)){
  const d=(p.x-ux)**2+(p.y-uy)**2;
  if(d<a){second=first;b=a;first=p;a=d;}else if(d<b){second=p;b=d;}
 }
 const len=Math.max(.01,Math.hypot(second.x-first.x,second.y-first.y));
 const nx=(second.x-first.x)/len,ny=(second.y-first.y)/len;
 const vx=first.vx-second.vx,vy=first.vy-second.vy;
 const stress=vx*nx+vy*ny;
 return {plate:first.id,neighbor:second.id,border:Math.sqrt(b)-Math.sqrt(a),stress,nx,ny,
  vx:first.vx,vy:first.vy,peerVX:second.vx,peerVY:second.vy,slip:vx*(-ny)+vy*nx};
}

// Tectonics sit below buildings, earthworks and soil strata. The atlas remains
// on stable map coordinates while procedural bed features are advected by the
// plates' horizontal displacement and their seams rise or sink.
export const GEOLOGY_FAULT_LIMIT=18;
export const geologyBase=()=>({version:1,drift:0,faults:[],revision:0});
export function geologyAt(s,x,y,create=false){
 const a=atlasHere(s,x,y);
 if(!a)return s.geology?.version===1?s.geology:null;
 if(atlasDepth(a,x,y)<ATLAS_COAST)return null;
 if(create&&s.geology?.version===1)a.geology??=geologyBase();
 return a.geology?.version===1?a.geology:null;
}
const geoHeightMaps=new WeakMap();
function geoFaultIndex(g,bucket){
 const grid=new Map();
 for(const f of g.faults??[]){
  for(let j=Math.floor((f.y-f.radius)/SIDE);j<=Math.floor((f.y+f.radius)/SIDE);j++)
   for(let i=Math.floor((f.x-f.radius)/SIDE);i<=Math.floor((f.x+f.radius)/SIDE);i++){
    const id=cellKey(i,j),prior=grid.get(id);
    if(prior)prior.push(f);else grid.set(id,[f]);
   }
 }
 bucket.grid=grid;bucket.beds=new Map();bucket.sources=new Map();
}
function geoBucket(g){
 let b=geoHeightMaps.get(g);
 if(b?.revision!==g.revision){
  b={revision:g.revision};geoFaultIndex(g,b);geoHeightMaps.set(g,b);
 }else if(b.beds.size>96_000)trimTerrainSamples(b.beds,88_000);
 return b;
}
function geoAffectedFaults(bucket,x,y){
 return bucket.grid.get(cellKey(...chunkAt(x,y)))??[];
}
// Fault coordinates are stored relative to the epicentre, so annexing a
// region preserves every fork. Only nearby samples evaluate these cuts.
function faultCanyon(f,across,along){
 let cut=0;
 for(const [a,b,c,d,width,depth] of f.channels??[]){
  if(across<Math.min(a,c)-width||across>Math.max(a,c)+width||along<Math.min(b,d)-width||along>Math.max(b,d)+width)continue;
  const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((across-a)*u+(along-b)*v)/(u*u+v*v)));
  const gap=Math.hypot(across-a-t*u,along-b-t*v);
  if(gap<width)cut=Math.max(cut,depth*(1-terrainFade(gap/width)));
 }
 return cut;
}
// Generation 11. Average motion over overlapping boundary belts. Pair
// weights fade at triple junctions instead of switching the second plate.
const crustNodes=new Map();
function crustNode(seed,i,j){
 const k=seed+'/'+i+','+j,prior=crustNodes.get(k);
 if(prior)return prior;
 const x=i*.5,y=j*.5;
 const u=x+2.7*strataFractal(seed,x,y,7.2,214,4),v=y+2.7*strataFractal(seed,x,y,7.4,215,4);
 const all=plateCandidates(seed,Math.floor(u/12),Math.floor(v/12),11);
 const rows=all.map(p=>({p,d:Math.hypot(p.x-u,p.y-v)})).sort((a,b)=>a.d-b.d);
 let vx=0,vy=0,rise=0,rift=0,shear=0,total=0;
 for(const a of rows){
  a.w=1-terrainFade((a.d-rows[0].d)/3.8);
  if(!a.w)continue;
  total+=a.w;vx+=a.w*a.p.vx;vy+=a.w*a.p.vy;
 }
 for(let n=0;n<rows.length;n++){
  const a=rows[n];if(!a.w)break;
  for(let l=n+1;l<rows.length;l++){
   const b=rows[l];if(!b.w)break;
   const dx=b.p.x-a.p.x,dy=b.p.y-a.p.y,du=a.p.vx-b.p.vx,dv=a.p.vy-b.p.vy;
   const w=4*a.w*b.w/(total*total*Math.max(.01,Math.hypot(dx,dy)));
   const normal=w*(dx*du+dy*dv);
   rise+=Math.max(0,normal);rift+=Math.max(0,-normal);shear+=w*Math.abs(dx*dv-dy*du);
  }
 }
 const row={vx:vx/total,vy:vy/total,rise,rift,shear};
 if(crustNodes.size>=16384)crustNodes.delete(crustNodes.keys().next().value);
 crustNodes.set(k,row);return row;
}
export function crustMotion(seed,x,y){
 const i=Math.floor(x/8),j=Math.floor(y/8),tx=terrainFade(x/8-i),ty=terrainFade(y/8-j);
 const a=crustNode(seed,i,j),b=crustNode(seed,i+1,j),c=crustNode(seed,i,j+1),d=crustNode(seed,i+1,j+1);
 const field=k=>blend(blend(a[k],b[k],tx),blend(c[k],d[k],tx),ty);
 return {vx:field('vx'),vy:field('vy'),rise:field('rise'),rift:field('rift'),shear:field('shear')};
}
function crustOffset(seed,x,y,age,bed,inland){
 const p=crustMotion(seed,x,y);
 const strength=terrainFade((bed-.29)/.72)*inland;
 const travel=age*(.095+.905*inland)*terrainFade((bed-.29)/.40);
 const fold=1-Math.min(1,Math.abs(strataFractal(seed,x,y,17,831,4))*2);
 const slip=terrainFade((p.shear-.22)/1.68);
 const lift=p.rise*(.53+1.32*fold*fold)-p.rift*(.28+.22*fold)-slip*.17;
 // Isostatic response saturates as the crust thickens. Slip and rifting
 // continue to advect the bed and the structures carried by the simulator.
 const vertical=strength*lift*(1+.63*(1-Math.exp(-age/6)));
 // Limit tectonic subsidence as overburden runs out near the shoreline.
 const room=Math.max(.01,bed-.16);
 return [travel*p.vx,travel*p.vy,vertical<0?room*Math.tanh(vertical/room):vertical];
}

function plateOffset(g,seed,x,y,worldX,worldY,bucket,bed,inland,gen){
 let dx=0,dy=0,dh=0;

 // Existing terrain metadata and settlements are stable, but plate ranges
 // are real relief in the terrain height function, not decorative models.
 if(gen>=11&&bed>.29){
  [dx,dy,dh]=crustOffset(seed,x,y,Math.min(64,g.drift??0),bed,inland);
 }else if(g.drift>0&&inland<1&&bed>.29){
  // Starter provinces retain their gentle terrain profile, but are still
  // coupled to the plates: long-running saves see the bed and lots creep too.
  const p=plateField(seed,x/SIDE,y/SIDE,gen),slow=g.drift*(1-inland)*.095;
  const dominance=terrainFade(p.border/.82);
  dx+=slow*blend((p.vx+p.peerVX)*.5,p.vx,dominance);
  dy+=slow*blend((p.vy+p.peerVY)*.5,p.vy,dominance);
  dh+=Math.min(slow,.7)*(1-terrainFade(p.border/1.5))*p.stress*.09;
 }
 if(gen<11&&inland&&bed>.29){
  const p=plateField(seed,x/SIDE,y/SIDE,gen);
  const age=Math.min(64,Math.max(0,g.drift??0))*inland,reliefAge=Math.min(age,8);
  const dominance=terrainFade(p.border/.82),vx=blend((p.vx+p.peerVX)/2,p.vx,dominance),vy=blend((p.vy+p.peerVY)/2,p.vy,dominance);
  dx+=age*vx;dy+=age*vy;
  const coast=terrainFade((bed-.29)/.74),edge=1-terrainFade(p.border/(2.85+.19*reliefAge)),core=1-terrainFade(p.border/(.95+.09*reliefAge));
  const compression=terrainFade((p.stress-.12)/1.34),tension=terrainFade((-p.stress-.20)/1.44);
  if(compression>0&&edge>0){
   const rough=mapNoise(seed,x-dx,y-dy,11,234,gen)*.58+mapNoise(seed,x-dx,y-dy,4,235,gen)*.42;
   const jagged=1-Math.abs(rough*2-1);
   dh+=coast*inland*compression*(2.25*edge+(2.0+5.7*jagged*jagged)*core);
  }
  dh+=coast*inland*edge*(reliefAge*p.stress*.17-tension*.42);
 }
 for(const f of geoAffectedFaults(bucket,worldX,worldY)){
  const u=worldX-f.x,v=worldY-f.y,r2=(u*u+v*v)/(f.radius*f.radius);
  if(r2>=1)continue;
  const strength=f.pose*(1-r2)**2;
  const perpendicular=u*f.nx+v*f.ny;
  const side=Math.tanh(perpendicular*.58);
  // Two sides slip opposite ways; a smooth seam envelope avoids opening
  // artificial square holes where chunks happen to meet.
  const travel=strength*(f.polarity<0?2.5:1.55);
  dx+=travel*side*(-f.polarity*f.nx-f.shear*f.ny);
  dy+=travel*side*(-f.polarity*f.ny+f.shear*f.nx);
  const rough=.80+mapNoise(seed,x,y,5,237,gen)*.38;
  const ridge=(1-terrainFade(Math.abs(perpendicular)/(5.55+1.14*f.pose)))*rough;
  dh+=strength*f.polarity*(.15+1.16*ridge);
  if(f.channels?.length)dh-=f.pose*faultCanyon(f,perpendicular,-u*f.ny+v*f.nx);
 }
 return [dx,dy,dh];
}
function plateLocation(s,g,x,y){
 const a=atlasHere(s,x,y),lx=x-(a?.dx??0),ly=y-(a?.dy??0),seed=a?.seed??s.seed,gen=(a?a.gen:s.settlementGen)??1;
 const inland=terrainFade((Math.hypot(lx,ly)-68)/62);
 if(!inland&&!g.drift&&!g.faults?.length)return [0,0,0];
 return plateOffset(g,seed,lx,ly,x,y,geoBucket(g),inland||g.drift?elevation(seed,lx,ly,gen):0,inland,gen);
}
export function plateDisplacement(s,g,x,y){
 if(geologyAt(s,x,y)!==g)return [0,0];
 return plateLocation(s,g,x,y);
}
// Natural vegetation and stone originate on the same source terrain as the
// advected bed. A stretched tile must not clone the resource at its source.
function plateSource(s,x,y){
 if(!s.geology||!s.atlas?.length&&!s.geology.faults?.length&&(s.geology.drift??0)<.55&&x*x+y*y<66**2)return null;
 const g=geologyAt(s,x+.5,y+.5);if(!g)return null;
 const bucket=geoBucket(g),key=cellKey(x,y);
 if(bucket.sources.has(key))return bucket.sources.get(key);
 const [u,v]=plateLocation(s,g,x+.5,y+.5),i=Math.floor(x+.5-u),j=Math.floor(y+.5-v);
 let source=null;
 if(i!==x||j!==y||Math.abs(u)+Math.abs(v)>.08){
  const [dx,dy]=geologyAt(s,i+.5,j+.5)===g?plateLocation(s,g,i+.5,j+.5):[0,0];
  source=Math.floor(i+.5+dx)===x&&Math.floor(j+.5+dy)===y?[i,j]:[NaN,NaN];
 }
 if(bucket.sources.size>=24_000)trimTerrainSamples(bucket.sources,22_000);
 bucket.sources.set(key,source);return source;
}
function geologyBed(g,seed,x,y,worldX,worldY,gen){
 const inland=terrainFade((Math.hypot(x,y)-68)/62);
 if(!inland&&!g.drift&&!g.faults?.length)return elevation(seed,x,y,gen);
 const bucket=geoBucket(g),key=cellKey(worldX,worldY),cached=bucket.beds.get(key);
 if(cached!==undefined)return cached;
 const bed=elevation(seed,x,y,gen);
 const [dx,dy,dh]=plateOffset(g,seed,x,y,worldX,worldY,bucket,bed,inland,gen);
 const z=(dx||dy?elevation(seed,x-dx,y-dy,gen):bed)+dh;
 bucket.beds.set(key,z);return z;
}

// Saved realms begin as an unbounded procedural seed. What can be transferred is
// an explicit finite atlas: charted country and every physical record in its save.
const ATLAS_LIMIT=8, ATLAS_SPAN=3072, ATLAS_ENTRIES=20_000;
const atlasFailure=message=>({ok:false,message});
const atlasCoords=/^(-?\d+),(-?\d+)$/;
const atlasWall=/^([hv]):(-?\d+),(-?\d+)$/;
const atlasTileMaps=['nodes','roads','roadTypes','roadLinks','roadBridges','roadLines','roadWidths','footpaths','plateTileOffsets','waters','tileEarth','terrainGrade','riverBeds','voxelWater','voxelStrata','waterFeeds','snowWater','sedimentBed','sedimentLoad'];
const atlasChunkMaps=['claims','earth','riverChart'];
const atlasObjectMaps=['buildings','drops','people','foes','known','formations','ballistae','roadJobs','bodyCarts','outdoorFurniture'];
const mapRows=(s,k)=>Object.entries(s[k]??{});
function chartWorld(s){
 const bounds={l:Infinity,r:-Infinity,t:Infinity,b:-Infinity};let count=0;
 const include=(x,y,r=0)=>{
  if(!Number.isFinite(x+y)||Math.abs(x)>800_000||Math.abs(y)>800_000)throw Error('A saved map coordinate is outside the atlas range.');
  bounds.l=Math.min(bounds.l,x-r);bounds.r=Math.max(bounds.r,x+r);
  bounds.t=Math.min(bounds.t,y-r);bounds.b=Math.max(bounds.b,y+r);
 };
 const point=(o,r=0)=>{if(o&&Number.isFinite(o.x)&&Number.isFinite(o.y))include(o.x,o.y,r);};
 const grid=(id,m)=>{
  const q=atlasCoords.exec(id);if(!q)throw Error('A saved terrain key cannot be imported.');
  include(Number(q[1])*m,Number(q[2])*m,m);
 };
 const consume=n=>{count+=n;if(count>ATLAS_ENTRIES)throw Error('This save has too many charted or physical records for one transfer.');};
 for(const a of s.atlas??[]){include(a.west??a.l,a.north??a.t);include(a.east??a.r,a.south??a.b);}
 for(const f of s.geology?.faults??[])include(f.x,f.y,f.radius);
 for(const p of Object.values(s.players??{})){
  if(!p)continue;
  point(p,2);point(p.goal);
  for(const q of Object.values(p.quests??{}))if(q.state==='active'){point(q.target);for(const stop of q.stops??[])point(stop);}
  const keys=Object.keys(p.vision??{});consume(keys.length);
  for(const key of keys)grid(key,SIDE);
 }
 for(const field of atlasTileMaps.concat(atlasChunkMaps)){
  const rows=Object.keys(s[field]??{});consume(rows.length);
  for(const key of rows)grid(key,atlasChunkMaps.includes(field)?SIDE:1);
 }
 for(const field of ['fineEarth','fineWater','fineSnow','fineSnowWet','finePackedSnow','fineSoil']){
  const rows=Object.keys(s[field]??{});consume(rows.length);
  for(const k of rows){
   if(!atlasCoords.test(k))throw Error('A saved fine terrain key cannot be imported.');
   const p=hexCenter(...k.split(',').map(Number),TERRAIN_HEX_RADIUS);include(p.x,p.y,TERRAIN_HEX_RADIUS);
  }
 }
 consume(Object.values(s.hexClaims??{}).reduce((n,v)=>n+(Array.isArray(v)?v.length:1),0));
 territoryRecordBounds(s,include);
 for(const field of [...atlasObjectMaps,'walls']){
  const rows=mapRows(s,field);consume(rows.length);
  for(const [,v] of rows){
   point(v,Number.isFinite(v.radius)?v.radius:0);point(v.a);point(v.b);
   if(field==='buildings')for(const q of [...(v.marketZone?.points??[]),...(v.marketZone?.holes??[]).flat(),...(v.marketZone?.slots??[])])point(q);
   if(field==='people')point(v.civicStall);
   if(field==='foes'){point({x:v.x0,y:v.y0});point(v.campDuty?.target);point(v.den);point(v.wanderGoal);}
   if(field==='formations'){point(v.base);for(const o of Object.values(v.anchored??{}))point(o);}
   if(field==='roadJobs'){
    for(const o of [...(v.route??[]),...(v.tiles??[])]){point(o);point(o.a);point(o.b);}
   }
  }
 }
 for(const [,v] of mapRows(s,'construction')){consume(1);point(v,Number.isFinite(v.radius)?v.radius:0);}
 for(const t of Object.values(s.director?.towns??{})){point(t);for(const q of t.scoutStops??[])point(q);}
 for(const e of Object.values(s.director?.events??{}))if(!e.finished)point(e.plan?.destination);
 for(const m of Object.values(s.markets??{}))if(!['done','cancelled'].includes(m.phase)&&atlasCoords.test(m.target))grid(m.target,SIDE);
 return bounds;
}
export function annexWorld(host,source){
 if(!host?.players?.[2]||!source?.players?.[2]||host===source||!Number.isInteger(source.seed))return atlasFailure('Choose a different saved realm.');
 if((host.atlas?.length??0)>=ATLAS_LIMIT)return atlasFailure('This campaign already has the maximum of eight annexes.');
 if(source.atlas?.length)return atlasFailure('Import the original realms separately; an atlas with existing annexes cannot be nested.');
 // Active caravans carry local participant, job and tent reservations. An
 // atlas is a physical copy, not a handoff of that live company.
 if(Object.values(source.nomadJourneys??{}).some(j=>j&&!['settled','lost'].includes(j.phase)))
  return atlasFailure('Settle the traveling nomad company in the source realm, then export and submit a fresh world transfer.');
 if(host.atlas?.some(a=>a.seed===source.seed))return atlasFailure('This realm seed already has an annex in the campaign.');
 if(Object.keys(host.outdoorFurniture??{}).length+Object.keys(source.outdoorFurniture??{}).length>512)
  return atlasFailure('Pack up some outdoor furnishings before joining these realms (maximum 512 across the combined world).');
 if(Object.values(source.markets??{}).some(o=>!['done','cancelled'].includes(o.phase))||
    Object.values(source.director?.events??{}).some(o=>!o.finished)||Object.values(source.director?.wars??{}).some(o=>o.state==='active')||
    Object.values(source.director?.messengers??{}).some(o=>!['done','lost'].includes(o.phase))||source.director?.wave||
    source.geology?.faults?.some(f=>f.event))
   return atlasFailure('Finish active expeditions, market orders, messenger journeys, quakes or waves in the source realm before transferring.');
 // Never copy another participant's fog map, account, private journals, or inventory.
 // Residents who were in a party stay at home in the new realm; the source is untouched.
 const chart={...source,players:{2:source.players[2]}};
 let original,current;
 try{original=chartWorld(chart);current=chartWorld(host);}catch(e){return atlasFailure(e.message);}
 const pad=SIDE*2,seam=SIDE*3,id='annex-'+((host.atlas?.length??0)+1);
 const left=Math.floor((original.l-pad)/SIDE)*SIDE,right=Math.ceil((original.r+pad)/SIDE)*SIDE;
 const top=Math.floor((original.t-pad)/SIDE)*SIDE,bottom=Math.ceil((original.b+pad)/SIDE)*SIDE;
 if(right-left>ATLAS_SPAN||bottom-top>ATLAS_SPAN)return atlasFailure('The source is too wide for a single charted annex (3,072 tiles per side, including the coast).');
 const l=Math.ceil((current.r+seam+SIDE)/SIDE)*SIDE;
 const dx=l-left,dy=0,r=right+dx,t=top+dy,b=bottom+dy;
 if(r+seam>800_000||Math.max(Math.abs(t-seam),Math.abs(b+seam))>800_000)return atlasFailure('There is not enough safe atlas space east of the current campaign.');
 const area={id,l,r,t,b,west:l-seam,east:r+seam,north:t-seam,south:b+seam,dx,dy,seed:source.seed,gen:source.settlementGen??1,surfaceGrain:Number(source.surfaceGrain===1),...(host.resourceRich===1?{resourceRichSince:host.time-Math.max(0,source.time-(source.resourceRichSince??source.time))}:{})};

 if(source.geology?.version===1){
  const g=source.geology,drift=g.drift;
  if(!Number.isFinite(drift)||drift<0||drift>64||!Array.isArray(g.faults)||g.faults.length>GEOLOGY_FAULT_LIMIT||
     g.faults.some(f=>![f.x,f.y,f.nx,f.ny,f.shear,f.pose,f.radius].every(Number.isFinite)||
       Math.abs(f.nx)>1||Math.abs(f.ny)>1||Math.abs(f.shear)>.85||f.pose<0||f.pose>3||f.radius<8||f.radius>26||![-1,1].includes(f.polarity)))
   return atlasFailure('The saved plate motion is invalid.');
  area.geology={...geologyBase(),drift,faults:g.faults.map(f=>({x:f.x+dx,y:f.y+dy,nx:f.nx,ny:f.ny,shear:f.shear,pose:f.pose,radius:f.radius,polarity:f.polarity,...(Array.isArray(f.channels)&&f.channels.length<=16&&f.channels.every(r=>Array.isArray(r)&&r.length===6&&r.every(v=>Number.isFinite(v)&&Math.abs(v)<=48)&&r[4]>0&&r[5]>0&&Math.hypot(r[2]-r[0],r[3]-r[1])>.05)?{channels:f.channels.map(r=>[...r])}:{})}))};
 }else if(host.geology?.version===1)area.geology=geologyBase();

 const staged=Object.fromEntries([...atlasTileMaps,...atlasChunkMaps,...atlasObjectMaps,'walls','hexClaims','fineEarth','fineWater','fineSnow','fineSnowWet','finePackedSnow','fineSoil'].map(k=>[k,{}]));
 const towns={},names=Object.create(null);
 const at=(o)=>{if(o&&Number.isFinite(o.x)&&Number.isFinite(o.y)){o.x+=dx;o.y+=dy;}return o;};
 const coord=(k,m=1)=>{
  const z=atlasCoords.exec(k);
  if(!z)throw Error('A saved map key cannot be shifted.');
  return cellKey(Number(z[1])+dx/m,Number(z[2])+dy/m);
 };
 const wallId=k=>{
  const f=/^f:(-?\d+),(-?\d+),(-?\d+),(-?\d+)$/.exec(k);
  if(f){
   const [a,b,c,d]=f.slice(1).map(Number);
   if(![a,b,c,d].every(Number.isSafeInteger))throw Error('A saved wall key is out of range.');
   return 'f:'+ [a+dx*WALL_ID_SCALE,b+dy*WALL_ID_SCALE,c+dx*WALL_ID_SCALE,d+dy*WALL_ID_SCALE].join(',');
  }
  const z=atlasWall.exec(k);
  if(!z)throw Error('A saved wall key cannot be shifted.');
  return z[1]+':'+cellKey(Number(z[2])+dx,Number(z[3])+dy);
 };
 const name=(k)=>typeof k==='string'&&Object.hasOwn(names,k)?names[k]:null;
 const idList=xs=>(xs??[]).map(name).filter(Boolean);
 const timeDelta=host.time-source.time;
 const clock=(o,ks)=>{for(const k of ks)if(Number.isFinite(o[k])&&o[k]>0)o[k]=Math.max(0,o[k]+timeDelta);};
 const move=(v,key)=>{if(v[key])at(v[key]);};
 const idFields=(obj,fields)=>{for(const k of fields)if(Object.hasOwn(obj,k))obj[k]=name(obj[k]);};
 const stow=(field,key,value)=>{if(Object.hasOwn(host[field]??{},key)||Object.hasOwn(staged[field],key))throw Error('The new annex would overlap existing records. No changes were made.');staged[field][key]=value;};
 const recoverFixture=(raw,pos,pile)=>{
  if(raw==null)return null;
  if(typeof raw!=='object'||Array.isArray(raw))throw Error('A saved furnishing state is invalid.');
  const o={};
  if(raw.stock!=null){
   if(typeof raw.stock!=='object'||Array.isArray(raw.stock))throw Error('A saved furnishing stockpile is invalid.');
   const entries=Object.entries(raw.stock);
   if(entries.some(([k,n])=>!COMMODITIES.includes(k)||!Number.isSafeInteger(n)||n<0)||entries.reduce((n,[,m])=>n+m,0)>512)
    throw Error('A saved furnishing stockpile is invalid.');
   if(entries.some(([,n])=>n>0))o.stock=Object.fromEntries(entries.filter(([,n])=>n>0));
  }
  if(o.stock&&raw.quality&&typeof raw.quality==='object')o.quality=Object.fromEntries(Object.keys(o.stock).filter(k=>Number.isFinite(raw.quality[k])).map(k=>[k,raw.quality[k]]));
  if(typeof raw.text==='string')o.text=raw.text.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').slice(0,240);
  if(Number.isFinite(raw.litUntil)&&raw.litUntil>source.time)o.litUntil=raw.litUntil+timeDelta;
  // Like construction reservations, a locally paid fixture batch is
  // settled physically during annexing, not assigned to an unrelated seat.
  if(raw.batch){
   const recipe=typeof raw.batch.item==='string'&&Object.hasOwn(INDUSTRY_RECIPES,raw.batch.item)?INDUSTRY_RECIPES[raw.batch.item]:null;
   if(!recipe||!Number.isFinite(raw.batch.ready))throw Error('A saved furnishing batch is invalid.');
   const pack=source.time>=raw.batch.ready?{[recipe.item]:recipe.count}:{...recipe.inputs};
   stow('drops',pile,{...pos,id:pile,pack,reserved:null});
  }
  return Object.keys(o).length?o:null;
 };
 try{
  for(const field of atlasObjectMaps)for(const [k] of mapRows(source,field)){
   if(field==='known'){names[k]=coord(k,SIDE);continue;}
   if(field==='foes'&&k[0]==='w'&&atlasCoords.test(k.slice(1))){names[k]='w'+coord(k.slice(1),SIDE);continue;}
   names[k]=id+':'+k;
  }
  for(const [k] of mapRows(source.director??{},'towns'))names[k]=atlasCoords.test(k)?coord(k,SIDE):(name(k)??id+':'+k);
  for(const [k,rows] of Object.entries(shiftedTerritoryRows(source,area,id=>source.buildings?.[id]?.type==='flag'?name(id):null)))stow('hexClaims',k,rows);
  for(const field of ['fineEarth','fineWater','fineSnow','fineSnowWet','finePackedSnow','fineSoil'])for(const [k,raw] of mapRows(source,field)){
   if(!atlasCoords.test(k))throw Error('Invalid fine terrain coordinates.');
   const [q,r]=k.split(',').map(Number),name=hexKey(q+dx*2,r);
   if(field==='fineWater'){
    if(!Number.isSafeInteger(raw)||Math.abs(raw)>2**24)throw Error('Invalid fine water volume.');
   }else if(field==='fineSoil'){
    if(!validSoilRow(raw))throw Error('Invalid soil moisture or plant health.');
    const shifted=[raw[0],raw[1],raw[2]+timeDelta];stow(field,name,shifted);continue;
   }else if(field==='finePackedSnow'){
    if(!Number.isInteger(raw)||raw<1||raw>(source.fineSnow?.[k]??0))throw Error('Invalid packed snow volume.');
   }else if(field==='fineSnow'||field==='fineSnowWet'){
    if(!Number.isInteger(raw)||raw<1||raw>(field==='fineSnow'?FINE_SNOW_MAX:FINE_SNOW_VOXEL-1))
     throw Error('Invalid fine snow volume.');
   }else if(!raw||!Number.isInteger(raw.n)||Math.abs(raw.n)>32||!Number.isFinite(raw.grade)||Math.abs(raw.grade)>1||
       !validRoadLayers(raw,EXCAVATION_LIMIT)||
       (raw.smoothBase!==undefined&&typeof raw.smoothBase!=='boolean')||(raw.opened!==undefined&&typeof raw.opened!=='boolean')||
       (raw.pools!==undefined&&(!raw.pools||typeof raw.pools!=='object'||Array.isArray(raw.pools)||Object.entries(raw.pools).some(([id,n])=>!(/^-?\d+$/.test(id))||Math.abs(Number(id))>EXCAVATION_LIMIT||!Number.isInteger(n)||n<1||n>EXCAVATION_AIR_WATER)))||
       (raw.fill!==undefined&&(!raw.fill||typeof raw.fill!=='object'||Array.isArray(raw.fill)||Object.entries(raw.fill).some(([id,n])=>!(/^-?\d+$/.test(id))||Math.abs(Number(id))>EXCAVATION_LIMIT||!Number.isInteger(n)||n<1||n>VOXEL_TENTHS-(raw.cuts?.[id]??0))))||
       (raw.cuts!==undefined&&(!raw.cuts||typeof raw.cuts!=='object'||Array.isArray(raw.cuts)||Object.entries(raw.cuts).some(([id,n])=>!(/^-?\d+$/.test(id))||Math.abs(Number(id))>EXCAVATION_LIMIT||!Number.isInteger(n)||n<1||n>VOXEL_TENTHS)))||
       Object.entries(raw.layers??{}).some(([level,value])=>!Number.isInteger(Number(level))||Math.abs(Number(level))>32||!['dirt','stone'].includes(value))){
    throw Error('Invalid excavated strata.');
   }
   stow(field,name,structuredClone(raw));
  }
  for(const field of atlasTileMaps.concat(atlasChunkMaps))for(const [k,raw] of mapRows(source,field)){
   const value=field==='claims'?name(raw):structuredClone(field==='nodes'&&host.resourceRich===1&&source.resourceRich!==1?migrateResourceRecord(source,k,raw):raw);
   if(field==='riverChart'&&value!==1&&value!==2&&value!==3&&value!==4&&value!==5&&value!==6&&value!==7&&value!==8&&value!==9&&value!==10)throw Error('A saved river survey is invalid.');
   if(field==='roadWidths'&&value!==1)throw Error('A saved road width is invalid.');
   if(field==='roadLines'&&(!value||typeof value.legacy!=='boolean'||!Array.isArray(value.lines)||value.lines.length>8||value.lines.some(l=>!Array.isArray(l)||l.length!==4||l.some(n=>!Number.isFinite(n)||n<0||n>1))||
    value.flatZ!=null&&(!Number.isFinite(value.flatZ)||Math.abs(value.flatZ)>128||!value.lines.some(l=>Array.isArray(value.bridgeLine)&&value.bridgeLine.length===4&&l.every((n,i)=>n===value.bridgeLine[i])))))throw Error('A saved road line is invalid.');
   if(field==='roadLines'&&value.bridgeGrade!=null){
    const grade=value.bridgeGrade;
    for(const g of [grade,...(grade.other?[grade.other]:[])])if(!g||typeof g.deck!=='boolean'||!Array.isArray(g.line)||g.line.length!==4||g.line.some(n=>!Number.isFinite(n)||n<0||n>1)||!Number.isFinite(g.z0+g.z1)||Math.max(Math.abs(g.z0),Math.abs(g.z1))>128||(!g.deck&&typeof g.bank!=='boolean'))throw Error('A saved bridge grade is invalid.');
   }
   if(field==='roadBridges'&&(!Number.isFinite(value)||value<=0||value>64))throw Error('A saved bridge height is invalid.');
   if(field==='claims'&&!value)throw Error('A claim points to a missing settlement flag. Repair the source save before transferring.');
   if(field==='nodes'){
    // Older records use the unchanged half-square fallback. Axial roots
    // carry only bounded local offsets, not absolute destination position.
    if((value.offsetU!==undefined||value.offsetV!==undefined)&&
       (!Number.isFinite(value.offsetU+value.offsetV)||value.offsetU<0||value.offsetU>=1||value.offsetV<0||value.offsetV>=1))throw Error('A saved resource root is invalid.');
    sealResourceDesignForTransfer(source,k,value);
    if(value.kind==='grass')for(const key of ['growthStart','growthEnd'])if(Number.isFinite(value[key]))value[key]+=host.time-source.time;
    if(value.regrows===true&&Number.isFinite(value.ready))value.ready+=timeDelta;
    else clock(value,['ready']);
    // A full historical offset, including times at or below zero, keeps
    // partial growth and active falls at the same age in the host realm.
    for(const key of ['growAt','fellAt'])if(Number.isFinite(value[key]))value[key]+=timeDelta;
   }
   if(field==='terrainGrade'&&(!Number.isFinite(value)||Math.abs(value)>1))throw Error('A saved terrain grade is invalid.');
   if(field==='riverBeds'&&(!Number.isInteger(value*8)||value<.125||value>100))throw Error('A saved riverbed is invalid.');
   if(['waterFeeds','snowWater'].includes(field)&&(!Number.isInteger(value)||value<0||value>(field==='snowWater'?22:(source.waterVolumeVersion===1?42:35)*(source.waterBodyVolume===2?2:1))))
    throw Error('A saved water or snow amount is invalid.');
   if(field==='sedimentBed'&&(!Number.isInteger(value)||Math.abs(value)>36))
    throw Error('A saved sediment bed height is invalid.');
   if(field==='sedimentLoad'){
    if(!value||!Number.isInteger(value.units)||value.units<1||value.units>9||!Number.isFinite(value.at))
     throw Error('A saved suspended sediment amount is invalid.');
    // Preserve remaining settling time when moving across campaign clocks.
    value.at+=timeDelta;
   }
   stow(field,coord(k,atlasChunkMaps.includes(field)?SIDE:1),value);
  }
  for(const [k,raw] of mapRows(source,'walls')){
   const w=at(structuredClone(raw));move(w,'a');move(w,'b');w.id=wallId(k);idFields(w,['flag']);stow('walls',w.id,w);
  }
  for(const field of atlasObjectMaps)for(const [k,raw] of mapRows(source,field)){
   const v=at(structuredClone(raw));v.id=name(k);
   if(!v.id)throw Error('A saved object cannot be assigned an annex ID.');
   idFields(v,['flag']);
   // Settled or abandoned caravan property can be copied, but not its old
   // membership or travel reservations. No journeys are imported.
   if(['buildings','people','bodyCarts','drops'].includes(field)&&v.nomadJourney){
    delete v.nomadJourney;
    if(field==='buildings'){
     delete v.nomadCots;delete v.nomadBedRole;delete v.nomadCot;
     delete v.nomadPlayerTent;delete v.nomadSteward;
    }
    if(field==='people'){delete v.nomadCare;delete v.nomadRank;}
    if(field==='bodyCarts'){
     delete v.nomadHitch;
     if(v.flag==null&&v.ownerRole==null)v.unclaimed=true;
    }
   }
   if(field==='known'){[v.cx,v.cy]=chunkAt(v.x,v.y);clock(v,['last']);}
   if(field==='buildings'){
    if(v.access)v.access=v.access.map(k=>coord(k));
    idFields(v,['advisor']);
    for(const p of [...(v.marketZone?.points??[]),...(v.marketZone?.holes??[]).flat(),...(v.marketZone?.slots??[])])at(p);
    if(v.door)clock(v.door,['closeAt']);
    clock(v,['nextVisitor','closesAt']);delete v.nextRoyalFavor;
    delete v.tavernGuests;delete v.tavernLodging;delete v.tavernRoomMaintenance;delete v.tavernRoomView; // Annexes do not import active lodging or campaign trips.
    // Private property titles use seats from the source realm. Those seats
    // are not copied and must not be mistaken for host realm identities.
    if(v.claimedBy!=null&&v.reservedHome===v.claimedBy)delete v.reservedHome;
    delete v.claimedBy;
    // Existing paid orders finish into local cargo, never into a host player's pack.
    for(const q of v.queue??[])q.role=null;
    if(v.fixtureState){
     if(typeof v.fixtureState!=='object'||Array.isArray(v.fixtureState)||Object.keys(v.fixtureState).length>256)
      throw Error('A building’s saved furnishings are invalid.');
     const rows=new Map((v.furniture?.placed??[]).map(f=>[f.id,f.floor]));
     const clean=[];
     for(const [id,state] of Object.entries(v.fixtureState)){
      const floor=rows.get(id)??Number(/^default:[a-z]+:(\d+):\d+$/.exec(id)?.[1]??0);
      if(!Number.isInteger(floor)||floor<0||floor>5)throw Error('A saved furnishing floor is invalid.');
      const fit=recoverFixture(state,{x:v.x,y:v.y,flag:v.flag,inside:v.id,...(floor?{houseHeight:floor}:{})},v.id+':fixture:'+id);
      if(fit)clean.push([id,fit]);
     }
     if(clean.length)v.fixtureState=Object.fromEntries(clean);else delete v.fixtureState;
    }
    if(v.yardClutter?.state){
     const yard=v.yardClutter,a=v.angle??(v.facing??0)*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
     if(!Number.isFinite(yard.u+yard.v))throw Error('A saved yard furnishing is invalid.');
     const fit=recoverFixture(yard.state,{x:v.x+yard.u*c-yard.v*s,y:v.y+yard.u*s+yard.v*c,flag:v.flag},v.id+':yard-fixture');
     if(fit)yard.state=fit;else delete yard.state;
    }
   }
   if(field==='outdoorFurniture'){
    const def=furnitureItem(v.item);
    if(!def||def.portableOnly||def.wallOnly||def.yardKind==='handcart'||![v.x,v.y,v.angle].every(Number.isFinite))
     throw Error('A saved outdoor furnishing is invalid.');
    v.kind=def.kind;v.yardKind=def.yardKind;v.angle=((v.angle%(2*Math.PI))+2*Math.PI)%(2*Math.PI);
    if(v.supportId)idFields(v,['supportId']);
    delete v.ownerRole;
    const fit=recoverFixture(v.state,{x:v.x,y:v.y,flag:v.flag},v.id+':fixture');
    if(fit)v.state=fit;else delete v.state;
   }
   if(field==='roadJobs'){
    idFields(v,['worker','source']);clock(v,['due']);
    if(v.colonyRoad){idFields(v,['colonyRoad','peer']);clock(v,['blockedSince']);}
    if(v.haul){idFields(v.haul,['courier']);if(!v.haul.courier){for(const [item,n] of Object.entries(v.haul.bag??{}))(v.material??={})[item]=(v.material[item]??0)+n;delete v.haul;}}

    for(const row of new Set([...(v.route??[]),...(v.tiles??[])])){
     at(row);move(row,'a');move(row,'b');if(row.id)row.id=wallId(row.id);
    }
   }
   if(field==='drops'){
    if(v.carryPack){
     const packType=physicalPackKind(v.carryPack.kind);
     if(!physicalPackId(v.id)||!packType)throw Error('A saved physical pack is invalid.');
     v.carryPack={...cleanPhysicalPack(v.carryPack,CARRY_PACK_COPY_LIMIT,k=>COMMODITIES.includes(k)||!!furnitureItem(k)),id:v.id,kind:v.carryPack.kind,slot:null};
     // Private seats never become the unrelated target realm's seats.
     delete v.ownerRole;v.unclaimed=true;
    }
    v.reserved=null;idFields(v,['inside','bodyBench','cartId','carriedByPerson']);
    if(raw.carriedByRole){
     const p=source.players?.[raw.carriedByRole];
     if(Number.isFinite(p?.x)&&Number.isFinite(p?.y)){v.x=p.x+dx;v.y=p.y+dy;v.inside=name(p.inside);v.houseHeight=p.houseHeight;}
     delete v.carriedByRole;
    }
    if(v.corpse&&Number.isFinite(v.corpse.fadesAt))v.corpse={...v.corpse,fadesAt:v.corpse.fadesAt+(realmCalendarTime(host)-realmCalendarTime(source))};
   }
   if(field==='bodyCarts'){
    const p=source.players?.[raw.driverRole];
    if(Number.isFinite(p?.bodyCartX)&&Number.isFinite(p?.bodyCartY)){v.x=p.bodyCartX+dx;v.y=p.bodyCartY+dy;}
    if(!Array.isArray(v.bodyIds)||v.bodyIds.length>3)throw Error('A handcart cargo list is invalid.');
    // Validate the exact handcart inventory that the source's normal Load
    // action can produce. Legacy carts count stacks; current carts use mass.
    if(v.cargo!=null&&(!v.cargo||Array.isArray(v.cargo)||typeof v.cargo!=='object'||
        Object.entries(v.cargo).some(([item,n])=>!(COMMODITIES.includes(item)||furnitureItem(item))||!Number.isSafeInteger(n)||n<1)||
        itemBagUnits(source,v.cargo)>300*100*realmStorageScale(source)))
     throw Error('A handcart item manifest is invalid.');
    v.bodyIds=idList(v.bodyIds.filter(key=>Object.hasOwn(source.drops??{},key)&&source.drops[key].cartId===k));
    delete v.driverRole;
   }
   if(field==='ballistae')v.role=2;
   if(field==='formations'){
    v.role=2;v.order='hold';v.members=idList(v.members);
    move(v,'base');v.anchored=Object.fromEntries(Object.entries(v.anchored??{}).flatMap(([key,pt])=>name(key)?[[name(key),at(pt)]]:[]));
   }
   if(field==='people'||field==='foes'){
    if(host.characterFoundationVersion===1&&rollCharacterFoundations(v))
     for(const key of ['hp','mana','stamina','food','water'])if(Number.isFinite(v[key]))
      v[key]=Math.min(v[key],foundationCapacity(v,key,key==='hp'?(v.maxHp??100):100));
    if(!validNaturalTalent(v.talentSeed))v.talentSeed=naturalTalentSeed(source.seed,raw.familyIdentity??raw.id??k);
    if(field==='foes'){idFields(v,['corpseId']);if(Number.isFinite(v.absorbedAt))v.absorbedAt+=timeDelta;}
    idFields(v,['home','job','town','inside','formerCivicJob','adventurer','bodyCarry','birthHome']);
    // Childcare wages and permission belong to identities in the source realm.
    delete v.childcare;delete v.babysitsChild;
    if(v.advisor){delete v.advisor.target;delete v.advisor.audience;v.advisor.next=host.time;v.advisor.briefedDay=null;}
    delete v.counsel;delete v.royalFavor;delete v.talking;
    delete v.royalDuty;delete v.royalCrown;delete v.royalTitle;delete v.royalDeployment;delete v.royalRegiment;
    idFields(v,['royalAdvisor','royalDeputy']);
    if(v.civicRank){const days=Math.floor(realmCalendarTime(host)/DAY)-Math.floor(realmCalendarTime(source)/DAY);
     for(const field of ['sinceDay','lastLifeDay','gainDay'])if(Number.isSafeInteger(v.civicRank[field]))v.civicRank[field]+=days;
    }
    if(v.civicStall){at(v.civicStall);idFields(v.civicStall,['source']);clock(v.civicStall,['next','ready']);}
    if(v.civic){idFields(v.civic,['bankBank','tavernSource','tavernInterest']);clock(v.civic,['buyAt','payRetry','tavernCheckAt','tavernTryAt']);if(v.civic.tavernCargo)idFields(v.civic.tavernCargo,['tavern']);}
    if(v.unit?.camp)v.unit.camp=name(v.unit.camp);
    if(v.unit?.hall)v.unit.hall=name(v.unit.hall);
    if(v.camp)v.camp=name(v.camp);
    delete v.campOrder;
    if(v.packSite&&atlasCoords.test(v.packSite))v.packSite=coord(v.packSite,SIDE);
    move(v,'den');move(v,'wanderGoal');clock(v,['wanderAt','wanderLimit']);
    if(v.campDuty){move(v.campDuty,'target');clock(v.campDuty,['after']);}
    if(Number.isFinite(v.x0)&&Number.isFinite(v.y0)){v.x0+=dx;v.y0+=dy;}
    clock(v,['mealUntil','workAt','socialAt','nextHit','lastVisit','nextRefresh','guardUntil','wardUntil']);
    if(v.buffs)clock(v.buffs,Object.keys(v.buffs));
    delete v.nav;delete v.tread;delete v.goblinResolve;delete v.combat;delete v.combatCue;delete v.construction;delete v.watchRecruit;
    if(v.tavernLodging)v.bed=false;delete v.tavernLodging;delete v.tavernLodgingRetry;delete v.tavernRoomService;delete v.tavernRoomCheck;delete v.seatFixture;delete v.seatPose;
    const roadTask=v.task?.kind==='road'?name(v.task.road??v.task.id):null;
    if(roadTask){if(v.task.road)v.task.road=roadTask;else v.task.id=roadTask;}
    else v.task=null;
    if(v.event&&source.director?.events?.[v.event]?.tavernStop)v.bed=false;
    v.event=null;v.messenger=null;v.party=null;v.goal=null;v.dest=null;v.customJob=null;
   }
   stow(field,v.id,v);
  }
  // Personal construction orders do not acquire a new owner on annex.
 // Their paid materials stay recoverable at the original site in the chart.
 for(const [k,raw] of mapRows(source,'construction')){
  const v=at(structuredClone(raw)),pack={};
  const courier=source.people?.[raw.haul?.courier]??source.foes?.[raw.haul?.courier];
  if(courier&&Object.keys(raw.haul?.bag??{}).length){
   const k2=id+':loaded:'+k,q=at({x:courier.x,y:courier.y});
   stow('drops',k2,{id:k2,...q,pack:{...raw.haul.bag},flag:name(raw.flag),reserved:null});
  }
  for(const item of ['wood','stone','fiber','dirt','ore','crystal'])if(Number.isInteger(v.materials?.[item])&&v.materials[item]>0)pack[item]=v.materials[item];
  if(Object.keys(pack).length){
   if(!Number.isFinite(v.x+v.y))throw Error('A construction site is missing its position.');
   const key=id+':reserved:'+k;stow('drops',key,{id:key,x:v.x,y:v.y,pack,flag:name(v.flag),reserved:null});
  }
 }
 for(const [k,raw] of mapRows(source.director??{},'towns')){
   const v=at(structuredClone(raw));v.id=name(k);if(Object.hasOwn(host.director?.towns??{},v.id))throw Error('This town would overlap an existing town.');
   if(atlasCoords.test(k))[v.cx,v.cy]=chunkAt(v.x,v.y);
   idFields(v,['flag','leader','captain','origin','target','parent','regent','advisor','overchief','founderTown','colonyRoad']);delete v.security;
   delete v.avoidCampPlot;delete v.nextCaptureSurvey;
   if(v.orcGovernor)idFields(v.orcGovernor,['camp','chief']);
   if(v.occupation){delete v.occupation.delegate;clock(v.occupation,['since','next','selectAt']);}v.structures=idList(v.structures);v.roster=idList(v.roster);
  if(v.regionalBuild){
   const q=v.regionalBuild;
   if(!Array.isArray(q.types)||q.types.length>48||q.types.some(k=>typeof k!=='string'||!/^([a-z]{1,24})$/.test(k))||
      !Number.isInteger(q.i)||q.i<0||q.i>q.types.length||!Array.isArray(q.houses)||q.houses.length>48||
      !Number.isFinite(q.origin?.x+q.origin?.y))throw Error('Invalid saved regional building survey.');
   q.houses=idList(q.houses);move(q,'origin');
  }
   if(Array.isArray(v.scoutStops))for(const point of v.scoutStops)at(point);
   if(v.project){
    move(v,'project');idFields(v.project,['flag','source','builder']);
    if(v.project.haul)idFields(v.project.haul,['courier']);
    clock(v.project,['started','nextWork','sourceAt']);
   }
   clock(v,['nextGrowth','nextGuard','raidAt','nextRecruit','nextOutpost','warAt','scoutDeadline','roadPatrolAt','tavernCompanyAt','colonyRoadSurveyAt']);
   // Separate campaigns cannot carry an existing diplomatic promise or hostile command into each other.
   v.relation=0;
   towns[v.id]=v;
  }
 }catch(e){return atlasFailure(e.message);}
 // Commit once all collision and reference validation is complete.
 for(const [field,contents] of Object.entries(staged)){
  if(['waterFeeds','snowWater','sedimentBed','sedimentLoad','riverChart','riverBeds','terrainGrade','hexClaims','fineEarth','fineWater','fineSnow','fineSnowWet','finePackedSnow','fineSoil'].includes(field)&&!host[field]&&!Object.keys(contents).length)continue;
  host[field]={...host[field],...contents};
 }
 if(host.waterCycle)host.waterCycle.imported=(host.waterCycle.imported??0)+['waterFeeds','snowWater','voxelWater']
  .reduce((total,field)=>total+Object.values(staged[field]).reduce((n,v)=>n+(Number.isFinite(v)?v:0),0),0);
 const newSnow=Object.values(staged.fineSnow).concat(Object.values(staged.fineSnowWet)).reduce((n,v)=>n+v,0);
 if(Object.keys(staged.fineWater).length||newSnow)host.fineWaterVersion=1;
 if(newSnow){host.fineSnowVersion=1;host.fineSnowRevision=(host.fineSnowRevision??0)+1;}
 const importedSoil=Object.values(staged.fineSoil);
 if(importedSoil.length){host.fineSoilVersion=1;host.soilPaintVersion=(host.soilPaintVersion??0)+1;}
 if(host.waterCycle){
  const quanta=Object.values(staged.fineWater).reduce((n,v)=>n+Math.abs(v),0)+newSnow*FINE_WATER_BUCKET/FINE_SNOW_PER_PACKET+importedSoil.reduce((n,v)=>n+v[0],0);
  host.waterCycle.importedFine=(host.waterCycle.importedFine??0)+quanta;
  if(Number.isInteger(source.fineOceanCarry)&&source.fineOceanCarry>0&&source.fineOceanCarry<128){
   const total=(host.fineOceanCarry??0)+source.fineOceanCarry;
   host.fineOceanCarry=total%128;
   if(total>=128)returnOceanWater(host,Math.floor(total/128));
  }
 }
 if(Object.keys(towns).length){host.director??={reports:[],serial:0,events:{},journal:[],towns:{}};host.director.towns={...host.director.towns,...towns};}
 if(Object.values(staged.walls).some(w=>w.shifted))host.movedWalls=true;
 (host.atlas??=[]).push(area);
 host.mapRevision=(host.mapRevision??0)+1;
 const p=source.players[2];
 const arrival={x:p.x+dx,y:p.y+dy,inside:name(p.inside)};
 return {ok:true,id,offset:{x:dx,y:dy},arrival,bounds:{minX:l,minY:t,maxX:r,maxY:b},towns:Object.keys(towns).length,seaWidth:seam};
}

// A seeded province has at most one cave complex. Existing sandstone/karst
// rows are not regenerated; newly discovered complexes use the same editable
// voxel bank as hand-dug mines. Budgeted discovery builds the whole feature in
// scratch before committing, so an uncharted half-gallery cannot trap anyone.
const KARST_PROVINCE=88;
const karstDry=(s,x,y)=>['grass','field','forest','hill','peak'].includes(terrain(s,Math.floor(x),Math.floor(y)));
const karstRoadMemo=new WeakMap();
function roadNearKarst(s,x,y){
 // Reserve the actual road cells and their narrow immediate shoulder.
 // roadSurfaceHeight is bridge-only; a dry road deserves equal protection.
 // Cache the square halo, not the more expensive bridge geometry, which
 // can otherwise request cold regional routes for every fine hex.
 let memo=karstRoadMemo.get(s);
 const topology=roadTopology.get(s);
 if(!memo||memo.revision!==s.mapRevision||memo.topology!==topology){memo={revision:s.mapRevision,topology,tiles:new Map()};karstRoadMemo.set(s,memo);}
 const a=Math.floor(x),b=Math.floor(y),key=cellKey(a,b);
 if(memo.tiles.has(key))return memo.tiles.get(key);
 let reserved=false;
 for(let v=b-1;v<=b+1&&!reserved;v++)for(let u=a-1;u<=a+1;u++){
  const k=cellKey(u,v);
  if(s.roadLines?.[k]||s.roadTypes?.[k]||s.footpaths?.[k]||roadAt(s,u,v)){reserved=true;break;}
 }
 memo.tiles.set(key,reserved);if(memo.tiles.size>8192)memo.tiles.clear();
 return reserved;
}
const protectedKarst=(s,x,y)=>territoryAt(s,x,y)||roadNearKarst(s,x,y)||
 wallBlocks(s,x,y,.5)||nearbyBuildings(s,x,y,1).some(b=>b.hp>0&&Math.hypot(x-b.x,y-b.y)<(b.radius??1)+.7)||
 !!s.tileEarth?.[cellKey(Math.floor(x),Math.floor(y))]||!!s.terrainGrade?.[cellKey(Math.floor(x),Math.floor(y))];
export function nearbyKarstSites(s,x,y,reach=38){
 const out=[];
 for(let j=Math.floor((y-reach)/KARST_PROVINCE);j<=Math.floor((y+reach)/KARST_PROVINCE);j++)
 for(let i=Math.floor((x-reach)/KARST_PROVINCE);i<=Math.floor((x+reach)/KARST_PROVINCE);i++){
  const site=s.karstSites?.['k2:'+cellKey(i,j)];if(site&&Math.hypot(site.x-x,site.y-y)<=reach)out.push(site);
 }
 return out;
}
export function karstAt(s,x,y){return s.fineEarth?.[hexKey(...terrainHex(x,y))]?.karst??null;}
// Large natural features count as terrain, rather than consuming the player's
// finite budget for new earthworks. Manual changes may still edit these rows.
export function manualFineEarthCount(s){
 let n=0;for(const e of Object.values(s.fineEarth??{}))if(!e.karst||e.magicGrade||e.magicLift||e.wardLift||e.graveDepth||e.layers||e.fill)n++;
 return n;
}
export function karstFloorAt(s,x,y){
 const [q,r]=terrainHex(x,y),e=s.fineEarth?.[hexKey(q,r)];
 if(!e?.karst||e.karstPart!=='gallery')return null;
 if(volumetricTerrainActive(s)){
  const c=volumeContext(s),roof=c.height(x,y);
  for(const [,floor,ceiling] of c.cavities(x,y)??[])if(ceiling-floor>.36&&floor<roof-.20&&[.035,.14,.25,.35].every(d=>c.density(x,y,floor+d)<=0))return floor;
 }
 for(const k of Object.keys(e.cuts??{}).map(Number).sort((a,b)=>a-b)){
  const floor=excavationVoidFloor(s,q,r,k);if(floor!=null&&[.035,.14,.25,.35].every(d=>!excavationSolid(s,x,y,floor+d)))return floor;
 }
 return null;
}
function* karstWork(s,px,py,radius,maxCandidates){
 let created=0,examined=0;
 const provinces=[];
 if(s.karstPending)provinces.push(s.karstPending.province);
 for(let j=Math.floor((py-radius)/KARST_PROVINCE);j<=Math.floor((py+radius)/KARST_PROVINCE);j++)
 for(let i=Math.floor((px-radius)/KARST_PROVINCE);i<=Math.floor((px+radius)/KARST_PROVINCE);i++){
  const id='k2:'+cellKey(i,j);
  if(s.karstPending?.province.id===id||s.karstSurveyed?.[id]||s.karstSites?.[id])continue;
  const x=KARST_PROVINCE*i+36+16*hash(s.seed,i,j,8841),y=KARST_PROVINCE*j+36+16*hash(s.seed,i,j,8842);
  const distance=Math.hypot(x-px,y-py);if(distance<=radius)provinces.push({i,j,id,x,y,distance});
 }
 // A partial plan is always resumed first, even after a host JSON reload.
 provinces.sort((a,b)=>Number(b.id===s.karstPending?.province.id)-Number(a.id===s.karstPending?.province.id)||a.distance-b.distance||a.id.localeCompare(b.id));
 for(const province of provinces){
  if(examined>=maxCandidates)break;
  const {i,j,id,x,y}=province,rand=k=>hash(s.seed,i,j,k);
  examined++;
  const finished=()=>{(s.karstSurveyed??={})[id]=1;delete s.karstPending;};
  let work=s.karstPending;
  if(!work||work.province.id!==id){
   // Reject occupied/reserved ground before building a large scratch plan.
   if(Math.hypot(x,y)<62||rand(8843)>.91||!karstDry(s,x,y)||nearbyBuildings(s,x,y,25).some(b=>Math.hypot(x-b.x,y-b.y)<25)){finished();yield;continue;}
   const [q,r]=terrainHex(x,y),center=hexKey(q,r),h0=fineColumnHeight(s,q,r);
   if(s.fineEarth?.[center]||h0<.30||protectedKarst(s,x,y)){finished();yield;continue;}
   work=s.karstPending={province,phase:'survey',survey:0,t:null,u:null,rows:[],validated:0};
   yield;
  }
  const [q,r]=terrainHex(x,y);
  const roll=rand(8844),kind=roll<.32?'ravine':roll<.76?'cavern':'cave';
  const refuge=kind==='cavern'&&rand(8849)<.36&&terrain(s,Math.floor(x),Math.floor(y))!=='peak';
  const strike=plateField(s.seed,x/SIDE,y/SIDE,11);
  const axis=((Math.round(Math.atan2(strike.nx,-strike.ny)*3/Math.PI)%6)+6)%6;
  const [a,b]=neighbors[axis],[c,d]=neighbors[(axis+1)%6];
  const length=kind==='ravine'?48+Math.floor(rand(8845)*13):refuge?47+Math.floor(rand(8845)*9):43+Math.floor(rand(8845)*11);
  const rampLength=29,inner=length-rampLength;
  const bend=t=>Math.round(2.1*Math.sin(.13*t+rand(8850)*3)*Math.sin(.14*t));
  const point=(t,u)=>{const Q=q+a*t+c*u,R=r+b*t+d*u;return {Q,R,...hexCenter(Q,R,TERRAIN_HEX_RADIUS),k:hexKey(Q,R)};};
  let clear=true;
  // Every iteration stores its cursor. There are no generator closures in
  // the serialized world, and a resumed host request does not repeat work.
  if(work.phase==='survey'){
   for(let t=-length+work.survey*6;t<=length;t+=6){
    const v=point(t,bend(t));
    if(!karstDry(s,v.x,v.y)||protectedKarst(s,v.x,v.y)||fineColumnHeight(s,v.Q,v.R)<.25||
       sitesFor(s,...chunkAt(v.x,v.y),s.settlementGen)){clear=false;break;}
    work.survey++;yield;
   }
   if(!clear){finished();yield;continue;}
   work.phase='shape';work.t=-length;
  }
  const left=point(-length,bend(-length)),right=point(length,bend(length));
  const lh=work.lh??=fineColumnHeight(s,left.Q,left.R),rh=work.rh??=fineColumnHeight(s,right.Q,right.R);
  if(Math.abs(lh-rh)>.75){finished();yield;continue;}
  const amplitude=kind==='ravine'?1.6+rand(8860)*.38:refuge?1.24:1.45+rand(8860)*.3;
  const floorAt=t=>{
   const f=(t+length)/(2*length),ramp=Math.min(1,Math.max(0,(length-Math.abs(t))/rampLength));
   const slope=blend(lh,rh,f);
   return blend(t<=0?lh:rh,refuge?Math.min(lh,rh)-amplitude:slope-amplitude,ramp);
  };
  const occupancy=[...Object.values(s.players??{}),...Object.values(s.people??{}),...Object.values(s.foes??{})]
   .filter(n=>n?.hp>0&&!n.dead&&!n.offline&&Math.hypot(n.x-x,n.y-y)<length*.6+12);
  if(work.phase==='shape'){
   for(let t=work.t;t<=length&&clear;t++){
    const central=Math.max(0,1-(t/Math.max(1,inner))**2);
    const widest=kind==='ravine'?5:refuge?22:kind==='cavern'?13:6;
    const wide=Math.max(2,Math.round(2+central*(widest-2)+(Math.abs(t)<inner?Math.sin(t*.23+rand(8870)*6)*1.6:0)));
    const branch=kind==='cavern'&&Math.abs(t-4)<9?Math.round(6*(1-Math.abs(t-4)/9)):0;
    const shift=bend(t),floor=floorAt(t),mouth=Math.abs(t)>=inner;
    for(let u=work.u??shift-wide;u<=shift+wide+branch;u++){
     const v=point(t,u),{Q,R,k}=v,h=fineColumnHeight(s,Q,R);
     if(s.fineEarth?.[k]||s.fineWater?.[k]||!karstDry(s,v.x,v.y)||h<.22||protectedKarst(s,v.x,v.y)||
        occupancy.some(n=>Math.hypot(n.x-v.x,n.y-v.y)<.75)){clear=false;break;}
     const lateral=Math.abs(u-shift),edge=lateral/Math.max(1,wide),roof=kind!=='ravine'&&!mouth&&!(refuge&&edge<.90);
     let target=mouth?blend(h,floor,terrainFade((length-Math.abs(t))/6)):
       kind==='ravine'&&edge>.72?blend(floor,h,Math.min(.72,(edge-.72)*2)):floor;
     const depth=Math.round((h-target)*10);
     if(depth>EXCAVATION_LIMIT-1||depth< -1||roof&&depth<8){clear=false;break;}
     const part=roof?'gallery':kind==='ravine'?'ravine':refuge&&!mouth?'court':'mouth';
     const n=roof||depth<=0?0:-depth;
     let grade=roof?target-h+.1*depth:target-h-n*.1;
     if(!roof&&depth<0){grade=0;target=h;}
     if(Math.abs(grade)>.12){clear=false;break;}
     const height=roof?Math.min(depth-2,Math.max(6,Math.round((kind==='cavern'?12:8)-edge*2+Math.sin(t*.25)*1.2))):0;
     // Compact scratch tuple, no live voxel/terrain mutation yet.
     work.rows.push([Q,R,n,grade,part,height,depth,target,t,u,h,lateral<=wide-1]);
     work.t=t;work.u=u+1;yield;
    }
    work.t=t+1;work.u=null;
   }
   if(!clear||work.rows.length<280){finished();yield;continue;}
   work.phase='validate';work.validated=0;
  }
  // Incrementally verify the whole footprint a second time. At the final
  // atomic boundary below, check mutable ownership/objects once more.
  for(let z=work.validated;z<work.rows.length;z++){
   const [Q,R]=work.rows[z],k=hexKey(Q,R),v=hexCenter(Q,R,TERRAIN_HEX_RADIUS);
   if(s.fineEarth?.[k]||s.fineWater?.[k]||protectedKarst(s,v.x,v.y)||
      occupancy.some(n=>Math.hypot(n.x-v.x,n.y-v.y)<.75)){clear=false;break;}
   work.validated=z+1;yield;
  }
  if(!clear){finished();yield;continue;}
  const mutable=[...Object.values(s.players??{}),...Object.values(s.people??{}),...Object.values(s.foes??{})]
   .filter(n=>n?.hp>0&&!n.dead&&!n.offline&&Math.hypot(n.x-x,n.y-y)<length*.6+12);
  const projects=[...Object.values(s.construction??{}),...Object.values(s.outdoorFurniture??{})]
   .filter(b=>Math.hypot(b.x-x,b.y-y)<length*.6+12);
  for(const [Q,R] of work.rows){
   const k=hexKey(Q,R),v=hexCenter(Q,R,TERRAIN_HEX_RADIUS);
   if(s.fineEarth?.[k]||s.fineWater?.[k]||protectedKarst(s,v.x,v.y)||mutable.some(n=>Math.hypot(n.x-v.x,n.y-v.y)<.75)||
      projects.some(o=>Math.hypot(o.x-v.x,o.y-v.y)<(o.radius??.5)+.40)){clear=false;break;}
  }
  if(!clear){finished();yield;continue;}
  if(volumetricTerrainActive(s)){
   const center=point(0,0),axesA=hexCenter(a,b,TERRAIN_HEX_RADIUS),axesB=hexCenter(c,d,TERRAIN_HEX_RADIUS);
   const volume={id,x:center.x,y:center.y,ax:axesA.x,ay:axesA.y,bx:axesB.x,by:axesB.y,
    kind,refuge,length,ramp:rampLength,inner,left:lh,right:rh,depth:amplitude,
    widest:kind==='ravine'?5:refuge?22:kind==='cavern'?13:6,bendPhase:rand(8850)*3,widthPhase:rand(8870)*6,
    reach:(length+24)*.5+2};
   volume.cracks=rimFissures(volume).filter(row=>{
    // The fracture can reach outside the old surveyed hex projection.
    // Reject only overlapping branches; do not reject the entire cave.
    for(let step=0;step<=row.length+.1;step+=.9){
     const t=crackSpine(row,step);
     for(const shift of [-row.width,0,row.width]){
      const p=rimPoint(volume,t+shift,row.side,step);
      if(protectedKarst(s,p.x,p.y)||!karstDry(s,p.x,p.y))return false;
     }
    }return true;
   });
   (s.volumetricFeatures??={})[id]=volume;s.volumetricFeatureRevision=(s.volumetricFeatureRevision??0)+1;
  }
  const earth=s.fineEarth??={},shallow=[],deep=[],rows=work.rows;
  for(const [Q,R,n,grade,part,height,depth,target,t,u,h,interior] of rows){
   const v={Q,R,...hexCenter(Q,R,TERRAIN_HEX_RADIUS)},k=hexKey(Q,R);
   const row={n,grade,opened:true,cuts:{},karst:id,karstPart:part,smoothBase:true,...(volumetricTerrainActive(s)?{karstBaseN:n,karstBaseGrade:grade}:{})};
   if(part==='gallery'){
    for(let l=1-depth;l<=height-depth;l++)row.cuts[l]=VOXEL_TENTHS;
    if(interior&&Math.abs(t)<inner-2)deep.push({...v,h:target,t,u,depth:h-target});
   }else if(interior&&Math.abs(t)>2)shallow.push({...v,h:target,t,u,depth:h-target,part});
   earth[k]=row;
  }
  // Surface resources are ordinary harvestable nodes, not a second invisible
  // inventory. Greenery belongs to the light near the entrances; deeper
  // exposed ravine/court stone deposits can be worked by normal miners.
  const resources=[];
  const resourceTiles=new Set();
  for(const v of shallow){
   if(v.part==='court'&&Math.abs(v.t)<8||v.depth<.12)continue;
   const tile=cellKey(Math.floor(v.x),Math.floor(v.y));
   if(resourceTiles.has(tile)||s.nodes?.[tile]||hash(s.seed,v.Q,v.R,8862)>.08)continue;
   resourceTiles.add(tile);
   const pick=hash(s.seed,v.Q,v.R,8863);
   const type=v.depth<.45?(pick<.39?'bush':pick<.70?'grass':'stone'):'stone';
   (s.nodes??={})[tile]={kind:type,offsetU:v.x-Math.floor(v.x),offsetV:v.y-Math.floor(v.y),
    cap:type==='stone'?3+Math.floor(pick*7):4,amount:type==='stone'?3+Math.floor(pick*7):4,ready:0};
   resources.push({x:v.x,y:v.y,kind:type,depth:v.depth});
  }
  const caches=[];
  // Lower-level deposits and fungi are real loose objects on the cave floor.
  // Sparse seeded positions leave space to move, and pickup is floor-aware.
  for(const v of deep){
   if(caches.length>=18||hash(s.seed,v.Q,v.R,8864)>.04||caches.some(o=>Math.hypot(o.x-v.x,o.y-v.y)<1.7))continue;
   const pick=hash(s.seed,v.Q,v.R,8865);
   caches.push({x:v.x,y:v.y,h:v.h,item:v.depth>1.55?(pick<.22?'crystal':pick<.63?'ore':'stone'):(pick<.23?'forestMushroom':pick<.52?'ore':'stone'),amount:pick>.78?3:1+Math.floor(pick*2)});
  }
  const anchor=point(0,bend(0)),site={id,x:anchor.x,y:anchor.y,kind,refuge,rows:rows.length,
   floor:floorAt(0),depth:amplitude,mouths:[{x:left.x,y:left.y},{x:right.x,y:right.y}],resources,caches,populated:false};
  (s.karstSites??={})[id]=site;finished();
  created++;s.mapRevision=(s.mapRevision??0)+1;markWaterChanged(s);
 }
 return created;
}
export function streamKarst(s,px,py,radius=64,maxCandidates=1,steps=Infinity){
 if(!(s.settlementGen>=11)||!Number.isFinite(px+py)||s.atlas?.length||Math.hypot(px,py)<16)return 0;
 // Runtime calls use bounded steps. Explicit test/survey passes can process
 // the whole candidate. A persisted pending plan resumes in either mode.
 const task=karstWork(s,px,py,radius,maxCandidates);
 for(let i=0;i<steps;i++){
  const step=task.next();if(step.done)return step.value;
 }
 return 0;
}
