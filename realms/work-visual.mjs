// Work effects follow realm time, not combat's retimed hit/swing clock.
import {gearEquippedItem} from './gear.mjs';

// Log axes are transverse to the carrier: depth first, then height.
const singleLog=Object.freeze([Object.freeze([0,0])]);
const twoLogs=Object.freeze([Object.freeze([-.055,0]),Object.freeze([.055,0])]);
const threeLogs=Object.freeze([...twoLogs,Object.freeze([0,.082])]);
export const workLogStack=qty=>qty>=3?threeLogs:qty>=2?twoLogs:singleLog;
const workKinds=new Set(['chop','forage','scoop','mine','reap','hammer','pickup','drop','dig','butcher','branches']);
const clamp=n=>Math.min(1,Math.max(0,n));
const curve=n=>(n=clamp(n),n*n*(3-2*n));
const mix=(a,b,n)=>a+(b-a)*n;
const workTools=Object.freeze({chop:'axe',mine:'pick',dig:'shovel'});
// Replicated peers disclose equipment cues, not their inventories.
const ownsUsableTool=(o,key)=>!o.pack||o.pack[key]>0||gearEquippedItem(o,key)?.durability>0;
export function visibleWorkEquipment(o){
 const key=o.earthHands;
 if(key==='bucket')return !o.pack||o.pack.water>0?key:null;
 if(key==='dirtBucket'){
  const dirt=o.wetSoilBucket?'wetDirt':'dirt';
  return !o.pack||o.pack[dirt]>0||o.excavationCarry?.[dirt]>0?key:null;
 }
 return ['hatchet','pick','shovel','shepherdCrook'].includes(key)&&ownsUsableTool(o,key)?key:null;
}
function workTool(o,q){
 const tool=workTools[q.kind];
 if(!tool||q.tool!==tool)return null;
 // Local/owned actors may have given away or worn out the tool after the
 // cue began. Peer cues already pass that check on the realm authority.
 const key=tool==='axe'?'hatchet':tool;
 return ownsUsableTool(o,key)?tool:null;
}
const item={
 wood:'wood',log:'wood',logs:'wood',branch:'wood',branches:'wood',plank:'planks',planks:'planks',timber:'planks',
 stone:'stone',ore:'stone',iron:'stone',copper:'stone',sand:'earth',earth:'earth',dirt:'earth',clay:'earth',
 forage:'forage',food:'forage',berries:'forage',berry:'forage',produce:'forage',apple:'forage',mushroom:'forage',herb:'forage',
 water:'water',dirtBucket:'dirtBucket',fiber:'fiber',grass:'fiber',meat:'meat',rawMeat:'meat'
};
export const workCargoShape=k=>typeof k==='string'&&k.length?(Object.hasOwn(item,k)?item[k]:'sack'):null;
export const workCargoInk=Object.freeze({
 wood:['#795036','#d1a872'],planks:['#a96d40','#e5be80'],stone:['#5b6670','#a5afae'],
 earth:['#805137','#b98550'],dirtBucket:['#805137','#b98550'],forage:['#486f36','#cf6479'],water:['#618c9c','#a2e2e6'],
 fiber:['#a68b49','#e1cf76'],meat:['#833d47','#dc8c83'],sack:['#9d7548','#dfbf87']
});
export function actorWorkFacing(o,pose){
 const x=(pose?.x??o.x)-o.x,y=(pose?.y??o.y)-o.y;
 return Number.isFinite(x+y)&&x*x+y*y>.018?Math.atan2(y,x):
  Math.atan2(o.aimY??0,o.aimX??(o.face<0?-1:1));
}
export const withoutActorWork=o=>o.workPose||o.workCargo||o.husbandryHand||o.husbandryOtherHand?{...o,workPose:null,workCargo:null,workCargoHand:null,workCargoQty:null,husbandryHand:null,husbandryOtherHand:null}:o;

const careCargo=Object.freeze({grain:'fiber',food:'forage',blackberry:'forage',huckleberry:'forage',
 salmonberry:'forage',serviceberry:'forage',rag:'sack',furn_bowl:'sack',shears:'stone',compost:'earth',water:'water'});
export function sampleActorWork(o,time){
 if(!o||o.ghost||o.dead||o.hp<=0||o.rescue||o.rest?.settled||!Number.isFinite(time))return null;
 const q=o.workPose, valid=q&&workKinds.has(q.kind)&&Number.isFinite(q.start+q.until)&&q.until>q.start;
 const container=visibleWorkEquipment(o);
 const handStock=o.carryPacks?.haul?.pack;
 const handCargo=Object.keys(handStock??{}).find(item=>handStock[item]>0);
 const careAvailable=!o.bodyCarry&&!o.bodyCart&&!o.carryingPlayerRole;
 const validHeld=held=>held&&['main','off'].includes(held.hand)&&Object.hasOwn(careCargo,held.item);
 const held=careAvailable?[o.husbandryHand,o.husbandryOtherHand].filter(validHeld):[];
 const [care,otherCare]=held;
 // Player workCargo may linger after a pickup went into the pack. Only a
 // physical hand load or a projected hand grip can keep the prop visible.
 const carriedCargo=handCargo??(o.workCargoHand||!(o.role>=2)?o.workCargo:null);
 const logQty=Math.max(1,Math.min(3,Math.floor(handStock?.wood??(o.workCargoHand?o.workCargoQty??1:1))));
 const carry=container==='bucket'?'water':container==='dirtBucket'?'dirtBucket':care?careCargo[care.item]:workCargoShape(carriedCargo);
 if(!valid||time<q.start||time>=q.until){
  if(!carry)return null;
  const swing=Math.sin(o.gait??0)*(o.stride??0)*.018;
  const grip=container==='bucket'||container==='dirtBucket'?'both':care?.hand??o.workCargoHand??o.carryPacks?.haul?.hand??'both';
  const side=grip==='off'?-1:grip==='main'?1:0;
  const heldWeight=h=>Math.min(.95,(h.item==='shears'?.72:.53)+Math.sqrt(Math.max(0,(h.qty??1)-1))*.06);
  const sidePoint=i=>[i*.246,i?.30:.36,(i?.47:.55)+swing];
  const off=otherCare?.hand==='off'||side<0,main=otherCare?.hand==='main'||side>0;
  return {kind:'carry',progress:0,blend:1,aim:actorWorkFacing(o),bend:0,weight:side?(care?heldWeight(care):.53):1,tool:null,cargo:carry,logQty,care:care?.item,container,sweep:0,rise:0,grip,
   hands:side?[[-.246,off?.25:0,off?.50+swing:.426],[.246,main?.25:0,main?.50+swing:.426]]:
    [[-.135,.29,.57+swing],[.135,.29,.57+swing]],bundle:sidePoint(side),
   ...(otherCare&&side?{extraCare:{cargo:careCargo[otherCare.item],care:otherCare.item,weight:heldWeight(otherCare),bundle:sidePoint(-side)}}:{})};
 }
 const t=(time-q.start)/(q.until-q.start),kind=q.kind;
 const pickup=kind==='pickup'||kind==='branches';
 const blend=curve(t/.13)*(pickup&&carry?1:kind==='drop'&&t<.35?1:curve((1-t)/.17)),aim=actorWorkFacing(o,q);
 let bend=0,tool=null,cargo=null,weight=0,sweep=0,rise=0,hands,bundle,contact=0;
 if(kind==='hammer'||kind==='mine'||kind==='chop'||kind==='dig'||kind==='reap'||kind==='butcher'){
  // Raise, contact, then recover. A smaller hammer or blade is light enough
  // for two strokes during the same logical work tick.
  const length=q.until-q.start;
  const n=kind==='hammer'||kind==='mine'?Math.min(24,Math.max(kind==='hammer'?2:1,Math.round(length/.36))):kind==='butcher'?2:1;
  const p=(t*n)%1;
  const push=curve(p<.57?p/.57:(1-p)/.43);
  const up=curve(p<.32?p/.32:Math.max(0,(.58-p)/.26));
  contact=curve(1-Math.abs(p-.57)/.13)*blend;
  tool=workTool(o,q);
  if(!tool){
   // Reach, pull, position, or press the material using both hands rather
   // than swinging an invisible implement.
   const low=kind==='hammer'?.41:kind==='chop'?.50:.61;
   bend=(kind==='hammer'?.32:.67)*push*blend;
   hands=[[-.15,.23+.16*push,low-.15*push],[.19-.07*push,.14+.30*push,low-.21*push]];
  }else{
   bend=(kind==='dig'?.76:kind==='mine'?.49:kind==='hammer'?.18:.30)*push*blend;
   sweep=(kind==='chop'?.72:kind==='mine'?.56:.31)*(up-push*.85);
   rise=mix(kind==='dig'?-.70:-.64,kind==='chop'?.99:kind==='mine'?.87:.70,up);
   hands=[[-.095,.16+.15*push,.50+.17*up-.15*push],[.17+.035*up,.25+.19*push,.55+.25*up-.19*push]];
  }
 }else if(kind==='scoop'){
  bend=curve(t<.55?t/.55:(1-t)/.45)*.85;
  cargo='water';weight=blend;
  const h=.51-bend*.42;
  hands=[[-.105,.24+bend*.08,h],[.15,.24+bend*.08,h]];bundle=[.025,.33+bend*.10,h-.047];
  contact=curve(1-Math.abs(t-.54)/.20)*.58;
 }else if(kind==='forage'){
  const reach=t<.55?curve(t/.55):curve((1-t)/.45);
  bend=.36*reach;
  cargo=workCargoShape(q.cargo)??'forage';
  weight=curve((t-.48)/.19)*blend;
  hands=[[-.16,.21,.54],[.18+.06*reach,.15+.30*reach,.52-.23*reach]];bundle=[.18+.06*reach,.20+.31*reach,.51-.23*reach];
 }else{
  const lower=t<.54?curve(t/.54):curve((1-t)/.46),dropping=kind==='drop';
  bend=lower*.99;
  const h=.57-bend*.46;
  cargo=workCargoShape(q.cargo)??carry??(kind==='branches'?'wood':'sack');
  weight=dropping?1-curve((t-.48)/.13):curve((t-.44)/.15)*blend;
  hands=[[-.14,.28+bend*.14,h],[.14,.28+bend*.14,h]];bundle=[0,.36+bend*.16,h-.017];
 }
 return {kind,progress:t,blend,aim,bend,tool,cargo,logQty,container,weight,sweep,rise,hands,bundle,contact};
}
