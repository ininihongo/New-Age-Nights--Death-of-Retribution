// Additional explicitly reviewed elemental upgrades. Only concrete mechanics
// that the shared real-time dispatcher can enact are listed. Entries are keyed
// by stable ability ID, never an ambiguous display name. A missing entry is not
// a generic substitute or permission to claim the original text was implemented.
const S=(id,target='foe',magnitude=1,duration=6,opts={})=>({op:'status',id,target,magnitude,duration,...opts});
const R=(feet,bonus=false,cone=false)=>({op:'range',distance:feet/5,...(bonus?{bonus:true}:{}),...(cone?{cone:true}:{})});
const V=(op,feet,target='self')=>({op,distance:feet/5,target});
const D=(n,sides,damageType='bludgeon',target='foe',opts={})=>({op:'damage',dice:[n,sides],target,damageType,...opts});
const H=(n,sides,target='self')=>({op:'heal',dice:[n,sides],target});
const C=(ids,target='self',count=1)=>({op:'cleanse',ids,target,count});
const I=(target='foe')=>({op:'interrupt',target});
const E=(target='self')=>({op:'extinguish',target});
const CH=amount=>({op:'chain',amount});
const A=(amount,target='self')=>({op:'shield',amount,target});
const X=(target='self',count=1)=>({op:'reset',target,count});
const HARM=['burn','acid','slow','root','stagger','aim','healBlock','wet','blind','stun','prone','silence','deaf','brittle','wireRestraint','bleed','poison','disease','fear','charm','sleep','paralysis'];
const clearAll=target=>C(HARM,target,99);
const B=(key,amount,target='self',duration=6)=>({op:'buff',key,amount,target,duration});
const Y=(trigger,effects,target='self',once=true)=>({op:'reactive',trigger,effects,target,duration:6,once});
const buffFeet=(feet,target='self')=>B('moveFlat',feet/9,target);
const WO=(action,opts={})=>({op:'world',action,target:'point',...opts});
const IM=(ids,target='self')=>({op:'immune',ids,target,duration:6});
const MIT=(factor,filter='any',target='self')=>({op:'mitigate',factor,filter,target,once:true,duration:6});
const SURV=(target='self')=>({op:'survive',target,duration:6});
const DISARM=(slot='weapon')=>({op:'disarm',target:'foe',slot});
const DISPEL=(steal=false)=>({op:'dispel',target:'foe',count:1,steal});
const rows=new Map();
function add(className,n,letters){
 const key='cls-'+className+'-'+String(n).padStart(2,'0');
 rows.set(key,Object.freeze({...rows.get(key),...letters}));
}
// Frontline: explicit reach, short steps, direct hits.
add('bellfounder',1,{A:R(5,true)});
add('bellfounder',3,{A:V('move',5),W:C(['slow','root'])});
add('bellfounder',9,{E:S('root'),A:CH(2)});
add('toll-bridge-warden',1,{A:R(10,true)});
add('toll-bridge-warden',5,{A:V('pull',15,'foe'),W:E()});
add('toll-bridge-warden',7,{F:D(2,6,'impact')});
add('toll-bridge-warden',8,{E:B('physicalDR',3)});
add('toll-bridge-warden',8,{A:B('ignoreHeavyArmorPace',1)});
add('kiln-breaker',3,{E:V('push',5,'foe'),A:V('move',10)});
add('kiln-breaker',5,{E:S('blind'),A:R(15,false,true),F:D(1,8,'shrapnel'),W:{op:'mortarClear',target:'self'}});
add('kiln-breaker',6,{A:R(20,true)});
add('kiln-breaker',10,{F:D(3,6,'fire','foes')});
add('cart-wright-ravager',1,{F:D(1,6,'piercing')});
add('cart-wright-ravager',5,{E:WO('cartCharge',{family:'rim',upgrade:'bleed',target:'self'}),A:WO('cartCharge',{family:'rim',upgrade:'overrun',target:'self'}),F:WO('cartCharge',{family:'rim',upgrade:'sparks',target:'self'}),W:WO('cartCharge',{family:'rim',upgrade:'oil',target:'self'})});
add('cart-wright-ravager',6,{F:D(1,6,'bludgeon')});
add('cart-wright-ravager',7,{F:D(1,4,'slashing')});
add('cart-wright-ravager',8,{A:CH(2),F:D(1,8,'slashing')});
// Perception: reach, physically interruptible action, precision damage.
// Blindsight and seeing through solid walls need their own sight policy,
// and are deliberately not replaced with range.
add('chimney-soot-augur',7,{W:C(['blind'])});
add('chimney-soot-augur',8,{E:V('push',10,'foe')});
add('chimney-soot-augur',10,{A:R(60)});
add('bell-wire-surveyor',3,{A:R(40)});
add('bell-wire-surveyor',7,{A:V('move',5)});
add('reliquary-appraiser',2,{A:V('move',10)});
add('reliquary-appraiser',8,{E:B('attackDisadvantage',1,'foe'),F:S('blind')});
add('reliquary-appraiser',10,{A:CH(2)});
// Endurance: actual movement, shield, healing and damage applied to real actors.
add('salt-marsh-ferryman',5,{A:V('move',10),F:D(1,6,'bludgeon')});
add('salt-marsh-ferryman',7,{F:D(1,6,'bludgeon')});
add('salt-marsh-ferryman',8,{F:D(1,6,'fire')});
add('salt-marsh-ferryman',10,{E:{op:'drownPool',target:'foe'},A:V('pull',15,'foe'),F:D(2,6,'bludgeon')});
add('plague-bell-sexton',6,{F:false}); // physical coffin ram still pending
add('plague-bell-sexton',3,{E:S('blind'),A:R(15,false,true)});
add('iron-lung-diver',2,{E:V('push',10,'foe'),A:V('move',15),F:D(1,8,'fire')});
add('iron-lung-diver',3,{F:D(1,6,'bludgeon')});
add('iron-lung-diver',5,{A:V('move',10),F:D(1,6,'bludgeon')});
add('iron-lung-diver',6,{A:R(100)});
add('iron-lung-diver',10,{F:D(2,6,'bludgeon')});
// Charisma and Intelligence: status effects with literal engine counterparts.
add('town-crier-herald',4,{A:R(60,false,true)});
add('debt-collector-cantor',6,{A:R(30)});
add('debt-collector-cantor',10,{A:R(20)});
add('funeral-mourner',1,{A:R(30),W:I()});
add('funeral-mourner',4,{E:S('slow','foe',.5),A:V('move',10),W:C(['slow','root'],'self',2)});
add('funeral-mourner',7,{A:R(30),W:A(10,'ally')});
add('funeral-mourner',10,{A:R(30),W:[clearAll('allies'),H(2,6,'allies')]});
add('cartographer-of-ruin',1,{E:S('root')});

add('cipher-weaver',6,{A:CH(2)});
add('clockwork-taxidermist',4,{E:V('push',10,'foe'),A:R(15,false,true)});
add('clockwork-taxidermist',7,{E:S('root')});

// Agility/Luck
add('rooftop-laundry-runner',2,{A:R(10),F:D(1,6,'slashing')});
add('rooftop-laundry-runner',4,{E:S('root'),A:R(20)});
add('rooftop-laundry-runner',6,{A:V('move',10)});
add('rooftop-laundry-runner',7,{A:R(20,true),F:D(1,6,'bludgeon')});
add('lantern-snuffer',5,{A:{op:'flashRelight',target:'self'},F:D(1,6,'fire'),W:C(['blind'])});
add('lantern-snuffer',7,{W:E('ally')});
add('lantern-snuffer',8,{F:D(1,6,'bludgeon')});
add('lantern-snuffer',9,{A:R(20,true)});
add('stray-dog-vagabond',7,{W:I()});
add('stray-dog-vagabond',9,{F:D(1,6,'bludgeon')});
add('stray-dog-vagabond',10,{W:[clearAll('self'),H(2,8)]});
add('coin-flip-arbiter',10,{W:[{op:'heal',target:'self',full:true},{op:'reset',target:'self',all:true}]});
// Second roster: the core resource pools, terrain, summons and out-of-turn
// effects are separate mechanics. Do not grant stand-ins for them.
add('the-cartographer',3,{E:S('root'),A:R(30)});
add('the-cartographer',4,{E:V('push',10,'foe'),A:R(10,true)});

add('the-debt-collector',5,{A:R(15,false,true),W:I()});
add('the-debt-collector',7,{E:S('healBlock','foe',.5),A:R(30)});
add('the-debt-collector',10,{E:S('root')});
add('the-bell-ringer-campanologist',1,{E:V('push',10,'foe'),A:R(5,true)});

add('the-bell-ringer-campanologist',5,{A:R(15),F:D(1,6,'fire')});
add('the-bell-ringer-campanologist',8,{E:S('stun'),A:V('move',15)});
add('the-taxidermist-scavenger-weaver',3,{A:R(30)});
add('the-taxidermist-scavenger-weaver',8,{A:R(20)});
add('the-courier-post-rider',3,{F:D(1,8,'bludgeon')});
add('the-courier-post-rider',7,{E:{op:'classFlare',target:'self',mode:'blind',radius:3},A:{op:'signalSupply',target:'self',mode:'fast'},F:{op:'classFlare',target:'self',mode:'burn',radius:3,dice:[1,6]},W:{op:'signalSupply',target:'self',mode:'rich'}});
add('the-glassblower',1,{A:R(60)});
add('the-glassblower',2,{W:A(12)});
add('the-glassblower',5,{E:S('blind','foes',1,6,{radius:3})});
add('the-glassblower',6,{A:R(15,false,true)});
add('the-ossuary-palanquin-bearer',6,{A:R(15,true)});
add('the-soul-lantern-shepherd',5,{A:R(30)});
add('the-bile-vicar-blood-bellows',2,{W:A(15,'ally')});
add('the-choir-master-of-the-damned',10,{E:S('stun','foes',1,6,{radius:6})});
add('the-phylactery-artificer',2,{A:R(10,true)});
add('the-phylactery-artificer',7,{W:X('ally',1)});


add('the-grave-robber-gambler',10,{W:[{op:'heal',target:'ally',full:true},{op:'reset',target:'ally',all:true}]});
// Explicit armour adaptations use flat physical reduction, not a tabletop
// d20 avoidance roll. Unsupported conditional armour/exposure remains absent.
add('bellfounder',4,{E:B('physicalDR',2,'allies')});
add('plague-bell-sexton',10,{E:B('physicalDR',2,'self',60)});
add('funeral-mourner',7,{E:B('physicalDR',2,'ally')});
add('the-debt-collector',1,{E:B('physicalDR',3)});
add('the-bell-ringer-campanologist',2,{E:B('physicalDR',3)});
add('the-bile-vicar-blood-bellows',2,{E:B('physicalDR',3,'ally')});
add('the-phylactery-artificer',3,{E:B('physicalDR',3,'ally')});
add('rooftop-laundry-runner',10,{A:B('move',2),F:[R(15),{op:'skylineStrike',line:'melee',target:'foe'}],W:{op:'skylineReset',target:'self'}});
// Independently operative elemental components, not trigger-dependent
// summons or a substitute for the original tabletop class machinery.
add('toll-bridge-warden',1,{W:{op:'approach',target:'self'}});
add('cartographer-of-ruin',10,{F:D(3,6,'impact','foes',{radius:3})});
add('clockwork-taxidermist',10,{F:D(3,6,'shrapnel','foes',{radius:3})});
add('the-glassblower',10,{F:D(4,6,'shrapnel','foes')});
add('the-bile-vicar-blood-bellows',9,{W:[E('allies'),C(['acid'],'allies')]});
// Direct damage types and literal conditions (pending combat runtime support).
add('bellfounder',1,{F:D(1,6,'thunder')});
add('kiln-breaker',3,{F:Y('crit',[D(2,6,'fire')])});
add('kiln-breaker',9,{W:C(['poison'])});
add('toll-bridge-warden',2,{E:[S('prone'),S('root')]});
add('toll-bridge-warden',6,{W:Y('hit',[{op:'heal',target:'self',amount:5}])});
add('salt-marsh-ferryman',4,{A:{op:'bonusCleanse',target:'self'},F:{op:'cauterize',target:'self'},W:C(['poison','bleed'])});
add('plague-bell-sexton',3,{W:C(['disease'])});
add('plague-bell-sexton',4,{W:{op:'revive',target:'ally',dice:[1,8]}});
add('plague-bell-sexton',5,{F:D(1,8,'necrotic')});
add('plague-bell-sexton',10,{W:Y('kill',[H(2,8)])});
add('iron-lung-diver',7,{W:[C(['bleed']),H(1,6)]});
add('town-crier-herald',7,{E:B('attackDisadvantage',1,'foe'),F:D(2,6,'psychic')});
add('town-crier-herald',8,{F:D(1,6,'radiant')});
add('debt-collector-cantor',5,{F:D(2,6,'psychic')});
add('debt-collector-cantor',7,{E:S('silence'),F:D(1,8,'psychic')});
add('debt-collector-cantor',10,{F:D(2,6,'psychic','foes')});
add('funeral-mourner',9,{A:{op:'lastWordStrike',target:'foe',line:'melee',mode:'free'},F:{op:'lastWordStrike',target:'foe',line:'melee',mode:'damage'},W:{op:'lastWordStrike',target:'foe',line:'melee',mode:'heal'}});
add('funeral-mourner',10,{F:D(2,6,'necrotic','foes')});
add('cartographer-of-ruin',10,{E:S('root','foes',1,6,{radius:3})});
add('bell-wire-surveyor',3,{F:D(1,6,'thunder')});
add('lantern-snuffer',7,{E:S('silence'),A:B('quietSteps',1),F:{op:'draftStrike',target:'foe',line:'melee'}});
add('stray-dog-vagabond',3,{E:{op:'scrapLuck',target:'self',mode:'shield'},A:{op:'scrapLuck',target:'self',mode:'find',radius:3},F:{op:'scrapLuck',target:'self',mode:'orb',radius:3},W:{op:'scrapLuck',target:'self',mode:'heal',radius:3}});
add('stray-dog-vagabond',5,{F:S('blind')});
add('the-debt-collector',1,{F:Y('block',[D(1,6,'piercing')])});
add('the-debt-collector',2,{F:D(1,6,'radiant')});
add('the-debt-collector',4,{F:D(1,8,'psychic')});
add('the-bell-ringer-campanologist',3,{E:S('silence')});
add('the-bell-ringer-campanologist',7,{E:S('prone','foes',1,6,{radius:3})});
add('the-soul-lantern-shepherd',10,{W:{op:'revive',target:'ally',amount:1}});
add('the-bile-vicar-blood-bellows',5,{W:C(['poison','disease'],'ally')});
add('the-choir-master-of-the-damned',10,{F:D(3,6,'necrotic','foes')});
add('the-phylactery-artificer',9,{F:D(1,8,'necrotic')});
add('the-shadow-puppeteer',6,{E:S('prone')});
add('the-grave-robber-gambler',5,{F:D(1,6,'necrotic')});
add('the-grave-robber-gambler',8,{F:D(1,6,'psychic')});
add('the-grave-robber-gambler',10,{F:D(3,6,'necrotic','foes')});
add('town-crier-herald',4,{F:D(1,8,'thunder','foes')});
add('funeral-mourner',8,{F:D(2,6,'necrotic','foes')});
add('the-choir-master-of-the-damned',2,{W:I()});
add('bellfounder',2,{E:B('armor',-1,'foe'),W:{op:'rustLoan',target:'foe'}});
add('kiln-breaker',7,{E:S('brittle','foe',2,6),F:{op:'shatterStrike',target:'self',line:'melee'}});
add('town-crier-herald',2,{E:{op:'classWrit',target:'self',mode:'weaken',radius:3},F:{op:'classWrit',target:'self',mode:'punish',radius:3},W:{op:'classWrit',target:'self',mode:'pause',radius:3}});
add('town-crier-herald',3,{E:B('armor',-2,'foe')});
add('the-bell-ringer-campanologist',4,{E:B('armor',-2,'foe')});
add('kiln-breaker',2,{W:B('resist:cold',.5)});
add('kiln-breaker',4,{W:B('resist:fire',.5)});
add('plague-bell-sexton',1,{W:B('resist:necrotic',.5)});
add('the-bell-ringer-campanologist',6,{W:[B('resist:force',.5),B('resist:psychic',.5)]});
add('the-courier-post-rider',5,{F:[B('resist:cold',.5),B('resist:fire',.5)]});
add('kiln-breaker',10,{W:{op:'shieldDamage',target:'self',factor:1}});
add('the-ossuary-palanquin-bearer',9,{W:{op:'shieldDamage',target:'self',factor:.5}});
add('kiln-breaker',6,{E:S('prone')});
add('the-bell-ringer-campanologist',7,{E:S('prone','foes',1,6,{radius:3})});
add('rooftop-laundry-runner',6,{F:S('prone')});
add('cart-wright-ravager',10,{F:D(3,6,'bludgeon','foes')});
add('the-phylactery-artificer',2,{F:Y('hit',[D(1,6,'necrotic')],'ally',false),W:Y('hit',[{op:'heal',target:'self',amount:5}],'ally',false)});
add('the-shadow-puppeteer',2,{F:Y('hit',[D(1,8,'bludgeon')],'ally')});
add('the-ossuary-palanquin-bearer',2,{E:Y('hit',[S('root')])});
add('the-ossuary-palanquin-bearer',6,{E:Y('hit',[S('root')])});
add('the-grave-robber-gambler',4,{W:Y('kill',[H(2,6)],'ally')});
// World hooks edit authoritative physical terrain/structures/water, respecting
// normal land and structure permission checks. Exact dice apply to structure HP.
add('bellfounder',10,{F:WO('structureDamage',{dice:[3,6]})});
add('kiln-breaker',1,{W:WO('repairGear',{target:'self'})});
add('bell-wire-surveyor',8,{F:WO('structureDamage',{dice:[2,6]})});
add('reliquary-appraiser',6,{F:WO('doorBreak',{instant:true})});
add('iron-lung-diver',7,{F:WO('doorSeal')});
add('the-cartographer',2,{W:WO('waterFill')});
add('cartographer-of-ruin',3,{E:WO('terrainPit',{radius:1,amount:.8}),W:WO('waterDrain',{radius:1})});
add('the-cartographer',6,{E:WO('terrainRaise',{amount:2,radius:1})});
add('the-bell-ringer-campanologist',7,{A:WO('terrainRubble',{radius:3,amount:.25})});
add('the-bell-ringer-campanologist',10,{E:[S('deaf','foes',1,6,{radius:2.5}),S('paralysis','foes',1,6,{radius:2.5})],F:WO('structureDamage',{dice:[4,6]})});
add('the-ossuary-palanquin-bearer',9,{E:WO('doorBreak',{instant:true}),F:WO('structureDamage',{dice:[2,6]})});
// Core resource operations are executed and charged by class-specific state.
add('the-debt-collector',1,{A:{op:'ledgerIntercept',target:'self'},W:{op:'coreLedger',duration:6,target:'self'}});
add('the-debt-collector',3,{F:{op:'coreForeclose',mode:'payout',target:'foe'},W:{op:'coreForeclose',mode:'heal',target:'self'}});
add('the-debt-collector',6,{W:{op:'coreDebtShield',target:'self'}});
add('the-bell-ringer-campanologist',1,{F:[D(1,6,'thunder'),{op:'coreResonance',target:'self',amount:1}]});
add('the-bell-ringer-campanologist',8,{F:{op:'coreOverload',mode:'damage',target:'foe'},W:{op:'coreOverload',mode:'heal',target:'self'}});
add('the-courier-post-rider',1,{E:{op:'coreKinetic',mode:'armor',target:'self'},A:buffFeet(15),F:{op:'coreKinetic',mode:'damage',target:'foe'}});
add('the-courier-post-rider',9,{F:{op:'coreKinetic',mode:'crit',target:'self'}});
add('plague-bell-sexton',7,{A:buffFeet(5)});
add('salt-marsh-ferryman',6,{A:buffFeet(10),F:{op:'tideStrike',target:'foe'}});
add('reliquary-appraiser',7,{E:{op:'veinShot',target:'self',mode:'slow'},A:{op:'veinShot',target:'self',mode:'quick'},F:{op:'veinShot',target:'self',mode:'bleed'},W:{op:'veinTourniquet',target:'self'}});
add('cart-wright-ravager',1,{E:buffFeet(-10,'foe')});
add('the-bile-vicar-blood-bellows',6,{E:buffFeet(-15,'foe')});
add('the-choir-master-of-the-damned',7,{A:buffFeet(10,'allies')});
add('the-ossuary-palanquin-bearer',7,{A:{...buffFeet(10,'allies'),radius:3}});
add('the-glassblower',3,{E:{...buffFeet(-15,'foes'),radius:3}});
add('plague-bell-sexton',8,{A:{op:'shorten',id:'stun',factor:.5,target:'self'}});
add('coin-flip-arbiter',10,{E:B('damageTaken',-1)});
// More precise plain damage families now supported by the combat authority.
add('bellfounder',5,{A:R(15,false,true)});
add('bellfounder',10,{A:R(30)});
add('plague-bell-sexton',9,{F:D(1,6,'radiant')});
add('iron-lung-diver',6,{F:D(1,8,'thunder')});
add('town-crier-herald',4,{W:{op:'shield',dice:[1,8],stat:'charisma',target:'ally'}});
add('funeral-mourner',6,{F:D(1,8,'psychic')});
add('cipher-weaver',5,{F:D(1,6,'psychic','foes')});
add('cipher-weaver',7,{F:D(2,6,'force')});
add('rooftop-laundry-runner',9,{A:I(),F:D(1,8,'thunder')});
add('lantern-snuffer',1,{A:R(40)});
add('coin-flip-arbiter',8,{A:I()});
add('the-cartographer',10,{F:D(3,6,'force','foes')});
add('the-ossuary-palanquin-bearer',6,{F:D(1,6,'necrotic')});
add('the-bile-vicar-blood-bellows',7,{F:D(1,6,'lightning')});
add('the-choir-master-of-the-damned',5,{F:D(1,8,'psychic')});
add('the-phylactery-artificer',5,{F:D(1,6,'lightning')});
add('the-phylactery-artificer',9,{A:R(40)});
add('the-shadow-puppeteer',10,{E:S('root','foes',1,6,{maxTargets:4})});
add('stray-dog-vagabond',6,{A:R(30,true)});
// Explicit defensive wards and item/active-buff actions; actual resulting
// inventory and mitigation are handled by the shared combat authority.
add('toll-bridge-warden',3,{W:IM(['displacement'])});
add('toll-bridge-warden',9,{E:DISARM(),W:DISPEL(true)});
add('kiln-breaker',2,{E:IM(['disarm'])});
add('cart-wright-ravager',9,{E:IM(['prone'])});
add('salt-marsh-ferryman',7,{E:IM(['displacement'])});
add('iron-lung-diver',3,{E:IM(['displacement'])});
add('iron-lung-diver',4,{E:SURV()});
add('debt-collector-cantor',4,{E:MIT(.5)});
add('debt-collector-cantor',5,{W:DISPEL()});
add('funeral-mourner',9,{E:SURV()});
add('cipher-weaver',8,{W:IM(['silence'])});
add('clockwork-taxidermist',2,{E:IM(['blind'])});
add('rooftop-laundry-runner',2,{W:DISARM()});
add('rooftop-laundry-runner',10,{E:IM(['slow','root'])});
add('lantern-snuffer',3,{E:DISARM('light'),A:{op:'wickStrike',target:'foe',line:'melee',mode:'step'},F:{op:'wickStrike',target:'foe',line:'melee',mode:'damage'}});
add('coin-flip-arbiter',10,{E:B('damageTaken',-1)});
add('stray-dog-vagabond',10,{E:SURV()});
add('the-debt-collector',7,{W:DISPEL(true)});
add('the-debt-collector',8,{A:DISARM()});
add('the-bell-ringer-campanologist',3,{W:DISPEL()});
add('the-courier-post-rider',4,{E:IM(['prone'])});
add('the-courier-post-rider',5,{A:IM(['slow','root'])});
add('the-ossuary-palanquin-bearer',4,{E:IM(['displacement','prone'])});
add('the-bile-vicar-blood-bellows',10,{E:SURV('allies')});
add('the-phylactery-artificer',8,{E:SURV('ally')});
add('the-phylactery-artificer',9,{E:DISPEL()});
add('the-grave-robber-gambler',4,{E:SURV('ally')});
// Summoning creates actual owner-bound actors. Corpse-looting debits real
// inventory; undead raising binds eligible corpses rather than spawning an
// unrelated prop or granting arbitrary items.
add('stray-dog-vagabond',1,{A:[R(30),WO('summon',{subtype:'hound'})]});
add('the-grave-robber-gambler',1,{
 E:WO('summon',{subtype:'bone-brute'}),
 A:WO('summon',{subtype:'skeletal-hound'}),
 F:WO('summon',{subtype:'ember-skull'}),
 W:WO('summon',{subtype:'healing-wisp'})
});
add('the-phylactery-artificer',6,{E:WO('summon',{subtype:'bone-golem'}),W:WO('minionHeal',{target:'self',subtype:'bone-golem',dice:[2,6]})});
add('the-taxidermist-scavenger-weaver',2,{W:WO('minionHeal',{target:'self',dice:[2,6]})});
add('the-grave-robber-gambler',2,{E:{op:'corpseFind',target:'self',item:'classMakeshiftShield'},A:{op:'corpseRemoteLoot',target:'self',radius:6},F:{op:'corpseFind',target:'self',item:'classVolatileOrb'},W:{op:'corpsePotion',target:'self'}});
add('the-grave-robber-gambler',10,{E:WO('corpseRaise',{target:'self',radius:6,all:true})});
add('the-shadow-puppeteer',1,{W:WO('corpseRaise',{target:'self'})});
add('the-choir-master-of-the-damned',10,{W:WO('corpseRaise',{target:'self',radius:6,all:true,duration:60})});
add('the-phylactery-artificer',1,{A:WO('soulHarvest',{target:'self',radius:12})});
// Soul-Capacitor carries a real finite resource and consumes charges for
// exact force damage and restoration; capacity/recharge are actual mutations.
add('the-phylactery-artificer',1,{
 E:{op:'coreSoulCapacity',target:'self'},F:{op:'coreSoulDamage',target:'foe'},W:{op:'coreSoulHeal',target:'self'}
});
add('the-phylactery-artificer',9,{W:{op:'coreSoulRecharge',target:'self'}});
add('the-phylactery-artificer',10,{W:{op:'coreSoulInfinite',target:'self'}});
add('the-bile-vicar-blood-bellows',1,{
 E:{op:'coreConduitLink',target:'ally',duration:6,mode:'redirect'},
 A:{op:'coreConduitLink',target:'ally',duration:6,mode:'blood'},
 F:{op:'coreThrallOvercharge',target:'self',duration:6},
 W:{op:'coreThrallDrain',target:'ally'}
});
add('the-bile-vicar-blood-bellows',10,{A:[R(60),{op:'coreConduitLink',target:'allies',duration:6}]});
// An Air reach modifier is useful even when it is the only purchased
// element, if the underlying action is explicitly a weapon swing or shot.
const armedReach=(rang,line)=>({...rang,base:{op:'attack',target:'foe',line}});
add('bellfounder',1,{A:armedReach(R(5,true),'melee')});
add('toll-bridge-warden',1,{A:armedReach(R(10,true),'melee')});
add('rooftop-laundry-runner',2,{A:armedReach(R(10),'melee')});
add('the-cartographer',4,{A:armedReach(R(10,true),'melee')});
add('the-bell-ringer-campanologist',1,{A:armedReach(R(5,true),'melee')});
add('the-bell-ringer-campanologist',5,{A:armedReach(R(15),'melee')});
add('the-phylactery-artificer',2,{A:armedReach(R(10,true),'melee')});
// Extinguishing is the intrinsic Snuff Bolt action, not a free damage strike.
add('lantern-snuffer',1,{A:{...R(40),base:WO('extinguishArea',{radius:.5})}});
// Movement is collision checked and uses actual facing/target coordinates.
add('the-debt-collector',3,{A:{...V('move',15),toward:'foe'}});
add('the-bile-vicar-blood-bellows',9,{A:V('move',15)});
add('toll-bridge-warden',7,{A:V('push',15,'foe')});
// Persistent triggerable traps and detection are authoritative world records.
add('bell-wire-surveyor',2,{E:WO('trapDetect',{target:'self',radius:3}),F:WO('trapDetonate',{target:'self',radius:6}),W:WO('trapSalvage',{target:'self',radius:3})});
add('bell-wire-surveyor',4,{E:WO('trapPlace',{subtype:'tripWire',prone:true}),A:[WO('trapDisarm',{target:'self',radius:3}),{op:'tempo',factor:.5}],F:WO('trapPlace',{subtype:'tripWire',bleed:true}),W:WO('trapRearm',{target:'self',radius:3})});
add('cipher-weaver',3,{E:WO('trapPlace',{subtype:'glyph'}),F:WO('trapPlace',{subtype:'blastGlyph',dice:[2,6]}),W:WO('trapPlace',{subtype:'healGlyph',amount:6})});
add('the-soul-lantern-shepherd',3,{E:WO('trapPlace',{subtype:'freeze'})});
add('lantern-snuffer',9,{E:WO('trapPlace',{subtype:'slowZone',radius:2})});
add('the-shadow-puppeteer',3,{F:WO('trapPlace',{subtype:'wire',radius:3,dice:[1,6]})});
add('the-bell-ringer-campanologist',7,{W:WO('trapClear',{target:'self',radius:3})});
add('cartographer-of-ruin',6,{F:WO('trapPlace',{subtype:'spike',dice:[1,6]})});
// Opposed saves are explicit and use the runtime's SPECIAL conversion.
add('bellfounder',5,{E:{...S('prone'),save:{stat:'agility'}}});
add('chimney-soot-augur',6,{E:B('save:endurance',2)});
add('salt-marsh-ferryman',4,{E:B('save:endurance',2)});
add('town-crier-herald',5,{E:{...S('root'),save:{stat:'perception'}}});
add('town-crier-herald',9,{E:{op:'royalSeal',target:'self',mode:'command'},A:{op:'royalSeal',target:'self',mode:'check'},F:{op:'royalSeal',target:'self',mode:'rally',radius:3},W:{op:'royalSeal',target:'self',mode:'pass'}});
add('town-crier-herald',10,{E:B('save:all',2,'allies')});
add('debt-collector-cantor',5,{E:{...S('stun'),save:{stat:'endurance'}}});
add('funeral-mourner',1,{E:B('save:perception',-2,'foe')});
add('clockwork-taxidermist',9,{E:B('save:agility',2)});
add('lantern-snuffer',5,{E:{...S('blind'),save:{stat:'endurance'}}});
add('the-courier-post-rider',5,{E:B('save:all',2)});
add('the-ossuary-palanquin-bearer',7,{E:{...B('save:all',2,'allies'),radius:3}});
add('bell-wire-surveyor',9,{E:B('save:all',-2,'foe')});
add('the-choir-master-of-the-damned',7,{E:{...B('save:all',-2,'foes'),radius:3}});
// Fear/charm/sleep/paralysis have actual combat and movement control hooks.
add('plague-bell-sexton',9,{E:IM(['fear','charm'])});
add('town-crier-herald',1,{W:C(['fear'],'allies')});
add('town-crier-herald',4,{E:C(['charm','sleep'],'allies',2)});
add('funeral-mourner',8,{E:S('fear','foes',1,6,{radius:3})});
add('the-choir-master-of-the-damned',2,{E:S('fear','foes',1,6,{radius:4})});
add('the-choir-master-of-the-damned',7,{W:C(['fear','charm','sleep'],'allies',3)});
add('the-ossuary-palanquin-bearer',7,{W:{...C(['fear','charm'],'allies',2),radius:3}});
add('iron-lung-diver',5,{W:C(['stun','paralysis'],'self',2)});
add('the-bile-vicar-blood-bellows',8,{E:IM(['stun','paralysis'])});
add('iron-lung-diver',1,{E:B('DR:bludgeon',3),F:{op:'pressurePunch',target:'self'}});
add('the-bell-ringer-campanologist',6,{E:[B('physicalDR',2),B('DR:thunder',2)]});
add('coin-flip-arbiter',4,{E:B('saveNext:all',2)});
add('coin-flip-arbiter',7,{E:B('saveDC',1)});
// A true faster swing and faster casting use the existing attack or actual
// named effect; timing is compared against the same underlying action.
// Corpse grafting uses actual gathered parts, selected recipes and live
// assembled minions. The harvested plate/core modifies actual minion stats.
add('the-taxidermist-scavenger-weaver',1,{
 E:WO('graftHarvest',{target:'self',subtype:'plating',radius:2.5}),
 F:WO('graftHarvest',{target:'self',subtype:'core',radius:2.5}),
 W:WO('graftExpand',{target:'self'})
});
add('the-taxidermist-scavenger-weaver',2,{
 A:WO('graftBind',{parts:2}),W:WO('minionHeal',{target:'self',subtype:'graft',dice:[2,6]})
});
add('the-taxidermist-scavenger-weaver',10,{E:WO('graftBind',{parts:3})});
add('clockwork-taxidermist',6,{W:WO('minionHeal',{target:'self',subtype:'graft',dice:[2,6]})});
add('cipher-weaver',3,{A:WO('trapDetonate',{target:'self',radius:6})});
add('bell-wire-surveyor',6,{E:WO('trapPlace',{subtype:'tripWire',restrain:true}),A:[R(15),WO('trapPlace',{subtype:'tripWire',length:3}),{op:'tempo',factor:.5}],F:WO('trapPlace',{subtype:'tripWire',cap:true}),W:{op:'fallAnchor',target:'self',duration:6}});
// Visibility expands actual authoritative sight; unspecified short range
// uses the class default 2.5 tiles, never a blanket reveal through solid walls.
add('chimney-soot-augur',1,{E:B('detectHidden',2.5),A:B('blindsight',3)});
add('bell-wire-surveyor',1,{E:B('tremorsense',4),W:{op:'draftSense',target:'self',mode:'groundwater'}});
add('bell-wire-surveyor',3,{E:B('truesight',2.5)});
add('iron-lung-diver',8,{A:B('darkvision',12)});
add('clockwork-taxidermist',2,{A:B('darkvision',12,'allies'),W:B('truesight',3)});
add('cartographer-of-ruin',4,{A:B('shareSight',12,'allies'),W:{op:'draftSense',target:'self',mode:'clearFog'}});
add('cipher-weaver',5,{E:B('noScry',1),W:WO('trailMask',{target:'self',party:true})});
add('the-soul-lantern-shepherd',8,{E:WO('ectoTrail',{target:'self',mode:'slow',duration:6}),A:WO('ectoTrail',{target:'self',mode:'pace',duration:6}),F:WO('ectoTrail',{target:'self',mode:'fire',duration:6}),W:WO('trailMask',{target:'self',party:true,scent:true})});
add('lantern-snuffer',4,{W:B('darkvisionVeil',1)});
add('the-cartographer',7,{A:B('shareSight',12,'allies'),W:{op:'draftSense',target:'self',mode:'revealIllusion'}});
add('the-soul-lantern-shepherd',4,{A:[B('darkvision',12,'allies'),B('truesight',12,'allies')]});
// Runtime predicates prevent conditional bonuses from applying out of context.
add('bell-wire-surveyor',1,{F:D(1,4,'piercing','foe',{condition:{who:'target',moving:true}})});
add('reliquary-appraiser',1,{F:D(1,6,'bludgeon','foe',{condition:{who:'target',creature:'construct'}})});
add('reliquary-appraiser',10,{E:[{...S('stun'),condition:{who:'target',creature:'construct'}},{...S('stun'),condition:{who:'target',creature:'undead'}}]});
add('plague-bell-sexton',1,{F:D(1,6,'radiant','foe',{condition:{who:'target',creature:'undead'}})});
add('iron-lung-diver',8,{F:D(1,6,'bludgeon','foe',{condition:{who:'target',status:'blind'}})});
add('chimney-soot-augur',2,{A:{...buffFeet(5),condition:{who:'self',inside:true}}});
add('lantern-snuffer',1,{E:S('blind','foes',1,6,{radius:2,condition:{who:'target',lightBelow:.4}})});
add('town-crier-herald',8,{W:{...S('sleep'),condition:{who:'target',hpBelow:.5}}});
add('stray-dog-vagabond',5,{E:{...B('armor',4),condition:{who:'self',status:'prone'}}});
add('stray-dog-vagabond',8,{
 E:{...B('physicalDR',3),condition:{who:'self',hpBelow:.5}},
 A:{...buffFeet(10),condition:{who:'self',hpBelow:.5}}
});
add('the-grave-robber-gambler',9,{E:[{...B('armor',4),condition:{who:'self',hpBelow:.5}},{...B('armor',4),condition:{who:'self',status:'prone'}}]});
add('the-taxidermist-scavenger-weaver',1,{A:WO('graftReaction',{target:'self'})});
// Mixed damage is one authority roll split across the named damage families,
// not doubled damage. Random elements select a real family at resolution.
add('funeral-mourner',1,{F:D(1,6,['thunder','psychic'])});
add('clockwork-taxidermist',4,{F:D(1,6,['fire','acid'],'foes')});
add('the-cartographer',3,{F:D(1,6,['necrotic','piercing'])});

add('the-soul-lantern-shepherd',5,{E:[S('deaf','foe',1,6),{op:'interrupt',mode:'magic',target:'foe',optional:true}],F:D(1,6,['thunder','necrotic'])});
add('the-bile-vicar-blood-bellows',2,{F:Y('hurt',[D(1,6,['acid','necrotic'])],'ally',false)});
add('the-choir-master-of-the-damned',2,{F:D(1,8,['psychic','necrotic'],'foes')});
add('the-choir-master-of-the-damned',4,{F:D(1,6,['slashing','necrotic'],'foes')});
add('the-grave-robber-gambler',6,{F:D(1,8,'randomElement')});
// Scoped scouting records expose only the selected actor's authorised facts.
add('debt-collector-cantor',1,{
 A:[WO('track',{target:'foe',distance:1056,duration:60}),{op:'mark',target:'foe',duration:60}],
 W:[WO('revealStats',{target:'foe'}),{op:'mark',target:'foe',duration:6}],
 E:[{op:'soulTether',target:'foe',mode:'anchor'},{op:'mark',target:'foe',duration:6}],
 F:{op:'mark',target:'foe',duration:6,necroticDice:[1,4]}
});
add('cartographer-of-ruin',9,{W:WO('revealStats',{target:'foe'})});
// Persistent class effects operate for a short three-round lease when the
// source text says each round but gives no duration. Periodic dice are rerolled
// by authority each round, not collapsed into fake one-time damage.
const aura=(side,effects,opts={})=>({op:'aura',target:'self',side,effects,interval:6,duration:18,...opts});
add('toll-bridge-warden',10,{W:aura('allies',[{op:'heal',target:'ally',amount:3}],{anchor:'point',radius:2})});
add('kiln-breaker',10,{E:{op:'gearDamage',target:'foe',slot:['shield','armor'],amount:10}});
add('cart-wright-ravager',10,{W:{op:'healPerHit',target:'self',dice:[1,8]}});
add('reliquary-appraiser',5,{F:{op:'gearDamage',target:'foe',slot:'weapon',amount:10}});
add('stray-dog-vagabond',8,{F:B('underdogStrike',1),W:B('healTakenBelow',1)});
add('the-glassblower',4,{E:S('bleed','foe',1,18,{dice:[1,4],interval:6})});
add('the-glassblower',4,{A:{op:'mineralSwap',target:'self'},F:{op:'razorEdge',target:'self',line:'melee'}});
add('the-bile-vicar-blood-bellows',3,{
 W:aura('allies',[IM(['acid','poison'],'ally'),H(1,4,'ally')],{radius:3})
});
add('the-bile-vicar-blood-bellows',6,{F:S('bleed','foe',1,18,{dice:[1,6],interval:6})});
add('the-bile-vicar-blood-bellows',8,{F:Y('hit',[D(1,8,'necrotic')],'self',false)});
// Tempo modifies the real activation of an intrinsic existing action.
// A ranged deployment is an actual sentry actor, not a projectile stand-in.
const fast=(base,factor=.5)=>({op:'tempo',factor,base});
add('bellfounder',2,{A:{op:'attack',target:'foe',line:'melee',fast:.5}});
add('cartographer-of-ruin',3,{A:fast(WO('terrainPit',{radius:.65,amount:.25}))});
add('the-cartographer',2,{A:fast(WO('terrainPit',{radius:.65,amount:.5}))});
add('the-phylactery-artificer',4,{A:[R(30),fast(WO('summon',{subtype:'turret'}))]});
// Additional literal defensive/reaction combinations.
add('the-courier-post-rider',3,{E:Y('hit',[S('prone')])});
add('salt-marsh-ferryman',1,{E:B('armor',1),F:{op:'brineTouch',target:'foe'},W:[B('resist:acid',.5),B('resist:disease',.5)]});
// The coin token is an actual finite class resource. A single authority flip
// resolves the selected effects together rather than rerolling for each.
add('coin-flip-arbiter',3,{
 E:{op:'coreDoubleDown',target:'self',mode:'mitigate'},
 F:{op:'coreDoubleDown',target:'self',mode:'damage'}
});
add('coin-flip-arbiter',4,{W:{op:'coreCoinRecharge',target:'self'}});
// Actual projectile interception operates on live in-flight projectile
// records before contact; reflectDamage uses the real incoming magic source.
const PG=(mode,filter='any',target='self')=>({op:'projectileGuard',mode,filter,target,once:true,duration:6});
add('bell-wire-surveyor',7,{F:{op:'selfCounterShot',target:'self',duration:6},W:PG('deflect')});
add('coin-flip-arbiter',6,{E:PG('reflect'),A:PG('deflect'),F:PG('reflectDamage','magic')});
add('stray-dog-vagabond',2,{E:PG('deflect','ranged')});
add('the-grave-robber-gambler',5,{E:PG('deflect')});
add('cart-wright-ravager',3,{E:WO('cartLock',{dc:18,duration:6})});
add('kiln-breaker',4,{F:PG('destroy','ranged')});
add('the-bell-ringer-campanologist',2,{A:PG('catch','ranged')});
// Reactions consume a real eligible attack, miss or saving throw. Grave
// Robber's deterministic Dead Man's Hand does not borrow a Coin class token.
const coinRx=(mode,requireFlip=true,target='self')=>({op:'coinReaction',mode,requireFlip,target,duration:6});
add('coin-flip-arbiter',1,{E:coinRx('negateCrit'),A:coinRx('flip'),F:coinRx('missToHit'),W:coinRx('saveToPass')});
add('coin-flip-arbiter',3,{A:{op:'coinExtraAttack',target:'self',line:'melee'},W:{op:'coreDoubleDown',target:'self',mode:'healing'}});
add('coin-flip-arbiter',4,{A:{op:'loadedRim',target:'self',mode:'reroll'},F:{op:'loadedRim',target:'self',mode:'max'}});
add('coin-flip-arbiter',5,{
 E:{op:'corePity',target:'self',mode:'armor'},
 A:{op:'corePity',target:'self',mode:'speed'},
 F:{op:'corePity',target:'foe',mode:'damage'},
 W:{op:'corePity',target:'self',mode:'heal'}
});
add('coin-flip-arbiter',8,{E:coinRx('negateCrit',false)});
add('the-grave-robber-gambler',3,{E:coinRx('negateCrit',false),F:coinRx('missToHit',false)});
add('plague-bell-sexton',8,{W:coinRx('rerollSave',false)});
add('the-soul-lantern-shepherd',7,{W:coinRx('rerollSave',false,'ally')});
// Separate wire mechanics: Earth sets a physical difficult-terrain wire;
// Water changes permissions on an existing owned wire, never grants a free
// damage trap or reuses an unpurchased sibling.
add('the-shadow-puppeteer',3,{
 E:WO('trapPlace',{subtype:'wire',radius:3,slowOnly:true}),
 W:WO('trapAllyPass',{target:'self',radius:3})
});
// Cantor interest is a bounded authoritative target resource, with periodic
// dice and penalties; healing spends real accrued stacks.
add('debt-collector-cantor',2,{
 E:{op:'coreInterest',target:'foe',mode:'save'},
 A:{op:'coreInterest',target:'foe',mode:'clock'},
 F:{op:'coreInterest',target:'foe',mode:'damage'},
 W:{op:'coreInterestCash',target:'self'}
});
// Meltdown Swing's intrinsic physical swing uses the actual held weapon.
 // Water converts damage from that real hit, without borrowing Fire's 3d6.
add('kiln-breaker',10,{W:{op:'shieldDamage',target:'self',factor:1,base:{op:'attack',target:'foe',line:'melee'}}});
// Corrections from the second-pass exactness audit. Snapshot auras now
// pulse actual buffs; cone attacks affect only the forward arc, and explicit
// multi-foe pushes preserve their intended target set.
add('bellfounder',3,{E:B('armor',2)});
add('bellfounder',4,{E:aura('allies',[B('physicalDR',2,'ally')],{radius:2.5})});
add('bellfounder',9,{F:D(1,8,'thunder')});
add('plague-bell-sexton',10,{E:B('armor',2,'self',60)});
add('funeral-mourner',7,{E:B('armor',2,'ally')});
add('funeral-mourner',8,{E:[R(15,false,true),S('fear','foes')]});
add('iron-lung-diver',2,{E:V('push',10,'foes')});
add('clockwork-taxidermist',4,{E:V('push',10,'foes')});
add('the-debt-collector',1,{E:B('armor',3)});
add('the-bell-ringer-campanologist',1,{E:V('push',10,'foes')});
add('the-ossuary-palanquin-bearer',7,{
 E:aura('allies',[B('save:all',2,'ally')],{radius:3}),
 A:aura('allies',[buffFeet(10,'ally')],{radius:3})
});
add('the-choir-master-of-the-damned',2,{E:[R(20,false,true),S('fear','foes')]});
add('the-choir-master-of-the-damned',7,{A:aura('allies',[buffFeet(10,'ally')])});
add('the-phylactery-artificer',3,{E:B('armor',3,'ally')});
// Explicitly invalidates earlier incomplete mappings. These must not fall
// through to generic legacy descriptions; they remain in the pending list.
add('cartographer-of-ruin',10,{E:false}); // actual burial/terrain missing
add('stray-dog-vagabond',5,{F:false}); // mud needs actual physical throw
add('reliquary-appraiser',6,{F:WO('doorHardware',{radius:.85})}); // real lock/hinge, not whole door destruction
add('the-phylactery-artificer',5,{F:false}); // arc must originate between tethered duo
add('the-shadow-puppeteer',2,{F:false}); // melee-only trigger missing
add('the-bile-vicar-blood-bellows',10,{E:false}); // repeated lethal protection pending
add('funeral-mourner',9,{E:false}); // duration-long defiance, not once
add('the-grave-robber-gambler',4,{E:false}); // duration-long survival, not once
add('toll-bridge-warden',6,{W:false}); // actual siphon cap pending
add('the-phylactery-artificer',2,{W:false}); // actual siphon cap pending
add('kiln-breaker',6,{F:false}); // molten splash projectile, not generic direct damage
// A real chimney/hearth fixture is removed under normal structure authority;
// the Air-only variant remotely triggers the underlying collapse without
// granting the Earth restraint, Fire damage, or Water protection.
add('chimney-soot-augur',10,{A:{...R(60),base:WO('structureCollapse')}});
// These named abilities are spells, so the ordinary channel currently
// requires empty hands/focus and cannot execute a held melee-weapon base.
// Retain their exact modifiers but do not claim standalone execution until
// a class-specific physical channel and corresponding weapon are available.
add('rooftop-laundry-runner',2,{A:R(10)});
add('the-cartographer',4,{A:R(10,true)});
add('the-bell-ringer-campanologist',1,{A:R(5,true)});
add('the-bell-ringer-campanologist',5,{A:R(15)});
add('the-phylactery-artificer',2,{A:R(10,true)});
add('kiln-breaker',10,{W:{op:'shieldDamage',target:'self',factor:1,base:{op:'attack',target:'foe',line:'melee'}}});
// Now supported by real post-contact receipts and persistent lethal wards.
add('the-bile-vicar-blood-bellows',10,{E:{...SURV('allies'),once:false}});
add('funeral-mourner',9,{E:{...SURV(),once:false}});
add('the-grave-robber-gambler',4,{E:{...SURV('ally'),once:false}});
add('toll-bridge-warden',6,{W:Y('hit',[{op:'heal',target:'self',damageCap:5}],'self',false)});
add('the-phylactery-artificer',2,{W:Y('hit',[{op:'heal',target:'self',damageCap:5}],'ally',false)});
add('toll-bridge-warden',5,{E:{...S('root'),requiresOp:'pull'}});
// Actual persistent light-obscuring fields. A damage or cleansing variant
// creates a non-covering field unless Earth explicitly supplies that cover.
const veil=(subtype,opts={})=>WO('veilCreate',{target:'self',subtype,duration:6,...opts});
const dispelVeil=(kinds,radius=2.5)=>WO('veilDispel',{target:'self',kinds,radius});
add('bellfounder',7,{
 E:veil('smoke',{radius:2.5,cover:true}),
 F:veil('smoke',{radius:2.5,cover:false,status:[{id:'burn',duration:1,magnitude:1.5}]}),
 W:veil('smoke',{radius:2.5,cover:false,cleanseIds:['poison']})
});
add('kiln-breaker',7,{W:veil('steam',{radius:2.5,cover:true})});
add('salt-marsh-ferryman',8,{E:dispelVeil(['darkness']),W:{op:'floatWarm',target:'allies',partyOnly:true}});
add('rooftop-laundry-runner',9,{W:dispelVeil(['smoke','spiritFog'])});
add('lantern-snuffer',10,{E:veil('darkness',{radius:4,cover:true}),A:{op:'blackoutMove',target:'self'}});
add('the-bell-ringer-campanologist',5,{
 E:veil('smoke',{radius:3,cover:true}),
 W:veil('smoke',{radius:3,cover:false,cleanseIds:['poison','fear']})
});
add('the-soul-lantern-shepherd',10,{E:veil('spiritFog',{radius:4,cover:true})});
// Explicit but unquantified small reactive benefits use the documented
// balance default of one d4; triggers still require real hit/block contact.
add('bellfounder',1,{W:Y('hit',[{op:'shield',target:'self',dice:[1,4]}],'self',false)});
add('bellfounder',3,{F:Y('block',[D(1,4,'piercing')],'self',false)});
add('bellfounder',6,{
 F:Y('block',[D(1,4,'thunder')],'self',false),
 W:Y('block',[H(1,4)],'self',false)
});
add('bellfounder',8,{F:Y('hit',[D(1,4,'thunder','foe',{condition:{who:'target',status:'stun'}})],'self',false)});
add('toll-bridge-warden',8,{F:Y('hurt',[D(1,4,'bludgeon')],'self',false)});
add('funeral-mourner',7,{F:Y('hurt',[D(1,4,'piercing')],'ally',false)});
add('lantern-snuffer',4,{E:{...B('invisible',1),condition:{who:'self',lightBelow:.4}}});
add('lantern-snuffer',6,{W:{op:'shield',target:'self',dice:[1,4],condition:{who:'self',lightBelow:.4}}});
add('lantern-snuffer',10,{F:Y('hit',[D(2,6,'necrotic','foe',{condition:{who:'target',lightBelow:.4}})],'self',false)});
// Gas is a real toxic moving veil and its removal targets existing fields.
add('kiln-breaker',3,{W:dispelVeil(['smoke','gas'])});
add('cartographer-of-ruin',7,{W:dispelVeil(['gas'])});
add('clockwork-taxidermist',4,{W:dispelVeil(['gas'])});
add('the-courier-post-rider',8,{W:{...dispelVeil(['smoke','gas']),behind:true}});
add('the-bile-vicar-blood-bellows',3,{
 A:veil('gas',{radius:3,cover:false,speed:1,travel:3,status:[{id:'poison',duration:1.5,magnitude:1}]}),
 W:veil('gas',{radius:3,cover:false,cleanseIds:['poison'],heal:true,dice:[1,4],interval:6})
});
// Paid, physically moving, recoverable thrown items. A real item must be
// equipped in-hand before activation; no fictitious projectile inventory.
const thrown=(source,opts={})=>({op:'throwItem',target:'foe',source,...opts});
add('stray-dog-vagabond',5,{F:thrown('raw',{item:'wetDirt',contactOnly:true,impact:[{...S('blind'),contact:true}]})});
add('kiln-breaker',6,{A:[R(20,true),thrown('heldWeapon')],W:{op:'recallItem',target:'self'}});
add('rooftop-laundry-runner',7,{A:[R(20,true),thrown('raw',{item:'furn_basket'})]});
add('the-phylactery-artificer',2,{A:{...R(10,true),base:{op:'attack',target:'foe',line:'melee',weapon:'sword'}}});
add('the-shadow-puppeteer',2,{F:{...Y('hit',[D(1,8,'bludgeon')],'ally'),filter:'melee'}});
// Marks bind an actual actor identity, and each element merges only its
// own flag into the current mark. Scope controls who benefits.
const mark=(opts={})=>({op:'mark',target:'foe',scope:'owner',duration:6,...opts});
add('toll-bridge-warden',6,{
 E:mark({attackPenalty:2}),A:[R(60),mark(),WO('track',{target:'foe',distance:12,duration:6})],
 F:mark({markDice:[1,6]}),W:mark({healOnHit:5})
});
add('bell-wire-surveyor',9,{
 E:mark({savePenalty:2}),F:mark({markDice:[1,8],scope:'party'}),
 W:mark({healDice:[1,4],scope:'party'})
});
add('town-crier-herald',3,{
 E:mark({armorPenalty:2}),F:mark({scope:'party',markDice:[1,6]}),
 W:mark({scope:'party',shieldOnKill:4})
});
add('cartographer-of-ruin',9,{E:mark({defense:2}),A:mark({dodge:true}),F:mark({markDice:[1,6]})});
add('reliquary-appraiser',4,{E:mark({defense:2}),A:mark({dodge:true}),F:mark({markDice:[1,8]})});
add('the-cartographer',7,{E:mark({scope:'party',defense:2}),F:mark({scope:'party',markDice:[1,6]})});
add('the-debt-collector',2,{
 E:mark({nonOwnerAttackPenalty:2}),A:[R(60),mark()],
 W:[R(60),mark(),WO('track',{target:'foe',distance:12,duration:6})]
});
add('debt-collector-cantor',8,{E:{op:'debtorForeclose',target:'foe',mode:'shackle'},A:{op:'debtorForeclose',target:'foe',mode:'teleport'},F:{op:'debtorForeclose',target:'foe',mode:'execute',dice:[3,6]},W:mark({healFullOnKill:true})});
add('the-courier-post-rider',9,{E:mark({suppressReactions:1})});
add('cart-wright-ravager',4,{W:B('carryCapacity',1)});
// Glass spires debit a genuine glass resource and merge selected parts
// into one construct. Shatter consumes a real owned construct once.
add('the-glassblower',7,{
 E:WO('glassSpire',{height:3}),
 A:[R(30),WO('glassSpire',{height:1})],
 F:WO('glassSpire',{attack:true}),
 W:WO('glassShatter',{status:[{id:'blind',duration:6,magnitude:1},{id:'bleed',duration:6,magnitude:1}]})
});
add('the-glassblower',3,{
 A:[R(60),WO('glassShatter')],
 F:WO('glassShatter',{damage:true,dice:[2,6],status:[{id:'bleed',duration:6,magnitude:1}]}),
 W:WO('glassShatter',{heal:true,dice:[1,4]})
});
// Throw modifiers merge into one physically paid item and one impact.
// The molten damage is an actual impact-centered splash, not target-only
// damage or an extra projectile. Unspecified splash radius is 1.5 tiles.
add('kiln-breaker',6,{
 E:thrown('heldWeapon',{impact:[{...S('prone'),contact:true}]}),
 F:thrown('heldWeapon',{impact:[D(2,6,'fire','foes',{radius:1.5,contact:true})]})
});
add('rooftop-laundry-runner',7,{F:thrown('raw',{item:'furn_basket',dice:[1,6],damageType:'bludgeon'})});
// Glass shattering uses the actual construct's death/impact point. Earth
// slow is the explicit -15 feet per round, not a generic percent slow.
add('the-glassblower',7,{W:WO('glassSpireShatter')});
add('the-glassblower',3,{E:WO('glassShatter',{moveFlat:-15/9,duration:6})});
add('the-glassblower',8,{
 E:WO('trapPlace',{subtype:'glass',radius:3,amount:1}),
 F:WO('trapPlace',{subtype:'glass',radius:3,amount:1,stepDice:[1,6]}),
 W:WO('trapAllyPass',{target:'self',radius:3})
});
add('the-glassblower',6,{W:WO('glassTile',{radius:.65})});
add('the-glassblower',6,{E:{op:'meltMail',target:'foes'}});
// Inventory authority validates the actual equipment/identity; temporary
// protection prevents real wear from breaking the held modular weapon.
add('kiln-breaker',2,{A:{op:'quickDraw',target:'self'}});
add('cart-wright-ravager',1,{W:B('weaponFloor',1)});
add('the-debt-collector',8,{E:{op:'handLock',target:'foe',duration:6}});
add('debt-collector-cantor',10,{E:[{...B('weaponJam',1,'foes'),radius:2.5},{...B('spellJam',1,'foes'),radius:2.5}]});
add('the-glassblower',6,{F:WO('glassVitrify',{radius:.65,damage:true,dice:[1,8],damageRadius:1.5})});
// Physical thrown objects enter the same single-custody interception path
// as paid arrows/bolts; return-to-sender redirects an actual in-flight shot.
add('the-courier-post-rider',6,{E:PG('catch','ranged'),A:PG('reflect','ranged')});
// Continuous protective auras refresh short leases only while in range;
// this avoids carrying a whole round of aura benefit after leaving.
add('bellfounder',4,{
 E:aura('allies',[B('physicalDR',2,'ally',.6)],{radius:2.5,interval:.5}),
 W:{op:'shield',target:'allies',radius:2.5,dice:[1,4]}
});
add('the-ossuary-palanquin-bearer',7,{
 E:aura('allies',[B('save:all',2,'ally',.6)],{radius:3,interval:.5}),
 A:aura('allies',[{...buffFeet(10,'ally'),duration:.6}],{radius:3,interval:.5})
});
// The movement bonus applies only to real steps toward the marked actor,
// and respects the party/owner scope of that element.
add('bell-wire-surveyor',9,{A:mark({scope:'party',moveToward:10})});
add('town-crier-herald',3,{A:mark({scope:'party',moveToward:10})});
add('the-courier-post-rider',9,{A:mark({scope:'owner',moveToward:15})});
add('debt-collector-cantor',3,{E:{op:'handLock',target:'foe',duration:6}});
add('the-debt-collector',8,{E:{op:'handLock',target:'foe',duration:6,weaponOnly:true}});
// Inherent named actions with no stated magnitude use explicit base
// actions, not an unpurchased element: echo locates actual sneaking foes,
// shockwave pushes a short five feet, and superheated air deals one d4.
add('bell-wire-surveyor',3,{
 A:[R(40),WO('revealHidden',{target:'self',radius:8,allowEmpty:true})],
 W:WO('shareReveal',{target:'self',radius:8})
});
add('the-debt-collector',5,{A:[R(15,false,true),V('push',5,'foes')]});
add('the-glassblower',6,{A:[R(15,false,true),D(1,4,'fire','foes')]});
// Projectile modifiers apply to a real moving shot and a real collision
// event. Delayed damage stores a genuine mitigated HP debit.
const shotLease=(mode,opts={})=>({op:'shotRule',target:'self',mode,duration:6,once:true,...opts});
// Actual ballistic and movement receipts; no bypass of solid cover.
add('bell-wire-surveyor',1,{A:{op:'tensionDodge',target:'self',duration:6}});
add('bell-wire-surveyor',5,{F:{op:'weaponEdge',target:'self',edgeDice:[1,6],rangedLong:true,duration:6},W:B('quietSteps',.75)});
add('cartographer-of-ruin',4,{E:{...B('denyPartialCover',1,'foe'),duration:6},F:B('rangedAccuracyDice',4)});
add('cartographer-of-ruin',5,{E:B('ignoreThreeQuarterCover',1),A:{...B('allyShotRange',6,'ally'),duration:6},F:{op:'artilleryStrike',target:'self'}});
add('chimney-soot-augur',8,{A:B('ignorePartialCover',1)});
add('bell-wire-surveyor',5,{E:shotLease('windProof'),A:shotLease('longRangePrecision',{once:false})});
add('stray-dog-vagabond',2,{A:shotLease('missBounce')});
add('the-grave-robber-gambler',5,{A:shotLease('missBounce')});
add('the-soul-lantern-shepherd',6,{E:[shotLease('windProof',{once:false}),shotLease('longRangePrecision',{once:false})],A:shotLease('bend90',{target:'ally'}),F:shotLease('ghostPrecision',{impactDice:[1,8]}),W:shotLease('guidedReturn',{target:'ally'})});
add('debt-collector-cantor',4,{
 A:Y('hurt',[{op:'moveAway',target:'self',distance:1}]),
 F:{op:'reflectDelayed',target:'self',duration:6},
 W:{op:'delayDamage',target:'self',delay:6,duration:6,once:true}
});
add('toll-bridge-warden',9,{F:{op:'damage',target:'foe',damageType:'bludgeon',statMod:'strength',factor:2}});
add('the-choir-master-of-the-damned',9,{W:{op:'shield',target:'self',statMod:'charisma',factor:2}});
add('funeral-mourner',5,{F:{op:'eulogySmite',target:'self'},W:{op:'revive',target:'ally',dice:[1,8],statMod:'charisma'}});
add('town-crier-herald',4,{W:{op:'shield',target:'ally',dice:[1,8],statMod:'charisma'}});
add('bellfounder',4,{A:{op:'areaModifier',targetOp:'aura',bonusRadius:2,requiresOp:'aura'}});
add('bellfounder',9,{
 E:{...S('root'),onProjectile:true},
 F:{op:'classProjectile',target:'foe',damageType:'thunder',dice:[1,8]}
});
// Real NPC target priority/lock operations; never forces a player to attack.
add('town-crier-herald',7,{A:{op:'taunt',target:'foe',duration:6},W:{op:'stealInspiration',target:'foe'}});
add('the-shadow-puppeteer',4,{E:B('attackDisadvantage',1,'foe'),F:B('flankEdge',1),W:{op:'dropAggro',target:'foe'}});
add('lantern-snuffer',2,{E:{op:'umbraStep',target:'self',distance:1,armor:true},A:{op:'umbraStep',target:'self',distance:4},F:{op:'umbraBackstab',target:'self',line:'melee'},W:{op:'dropAggro',target:'self',radius:12,clearMarks:true}});
add('town-crier-herald',6,{E:B('armorPerNearbyAlly',1)});
add('reliquary-appraiser',8,{W:{op:'dropAggro',target:'foe'}});
add('stray-dog-vagabond',6,{E:{op:'taunt',target:'foe',duration:6}});
// Annealed spire survives one otherwise lethal actual contact at 1 HP.
add('the-glassblower',9,{E:WO('glassFortify')});
add('iron-lung-diver',4,{A:B('sprintCost',1)});
// Weapon edges are typed bonuses on actual equipped-weapon contact,
// not extra fictitious attacks. Bypass distinguishes armor from flat DR.
const edge=(target,n,d,damageType,opts={})=>({op:'weaponEdge',target,edgeDice:[n,d],...(damageType?{damageType}:{}),duration:6,...opts});
add('kiln-breaker',1,{E:B('physicalDRBypass',.5)});
add('reliquary-appraiser',2,{E:B('armorBypass',1)});
add('the-bell-ringer-campanologist',4,{F:B('physicalDRBypass',1)});
add('the-phylactery-artificer',2,{
 E:[B('armorBypass',1),B('physicalDRBypass',1)],
 F:edge('ally',1,6,'necrotic'),
 W:{op:'weaponEdge',target:'ally',healOnHit:5,duration:6}
});
add('town-crier-herald',10,{F:edge('allies',2,6)});
add('the-ossuary-palanquin-bearer',7,{F:edge('allies',1,4,'necrotic',{radius:3})});
add('the-bile-vicar-blood-bellows',8,{F:edge('self',1,8,'necrotic')});
add('plague-bell-sexton',6,{E:{...B('armor',2),arm:true,condition:{carryingAlly:true}},A:{...B('carryAllyFullSpeed',1),arm:true,condition:{carryingAlly:true}},W:{op:'coffinAreaWard',target:'ally',radius:3}});
// Restored glass is reconstructed only from an actual paid shard; the
// separate recycling action consumes one other shard for temporary HP.
add('the-glassblower',9,{
 A:WO('glassReshape'),
 F:WO('glassAmplify'),
 W:WO('glassRecycle')
});
add('the-soul-lantern-shepherd',9,{E:mark({suppressReactions:1})});
// Interrupts require an actual matching active action and countered magic
// aborts rather than releasing an unintended ordinary cantrip.
add('town-crier-herald',5,{W:{op:'interrupt',mode:'dash',target:'foe'}});
add('rooftop-laundry-runner',9,{E:[S('deaf','foe',1,6,{sourceType:'thunder'}),S('stagger','foe',1,6,{sourceType:'thunder'})],A:{op:'interrupt',mode:'any',target:'foe'}});
add('coin-flip-arbiter',8,{
 A:{op:'interrupt',mode:'any',target:'foe'},
 F:{...coinRx('autoCrit',false),target:'self'}
});
add('the-bell-ringer-campanologist',3,{A:{op:'interrupt',mode:'magic',target:'foes',radius:4}});
add('bell-wire-surveyor',10,{E:{...S('silence','foes',1,6),condition:{who:'target',magicUser:true}}});
add('cipher-weaver',10,{F:{...coinRx('autoCrit',false),filter:'magic'}});
// Choir bonds are real identity-bound ally/thrall pairs. Split budgets
// and coordinated contact are handled by the shared combat authority.
const choirBond=mode=>({op:'choirBond',target:'ally',mode,duration:6});
add('the-choir-master-of-the-damned',1,{
 E:choirBond('armor'),F:choirBond('sync'),W:choirBond('shield')
});
add('the-choir-master-of-the-damned',8,{
 E:choirBond('shareDamage'),W:choirBond('shareHeal')
});
add('cipher-weaver',1,{E:B('immune:counterspell',1)});
add('cipher-weaver',4,{W:B('rerollOnes',1)});
// Deep chasms are actual contiguous impassable terrain. Water variant
// fills only a real chasm from its paid source; Air accelerates the smaller
// intrinsic tear without granting the Earth element's larger width.
add('the-cartographer',2,{
 E:WO('terrainChasm',{radius:1.5,amount:1.4}),
 A:fast(WO('terrainChasm',{radius:.65,amount:1.4})),
 F:WO('terrainChasm',{radius:.65,amount:1.4,sharp:true}),
 W:WO('waterFill',{requiresChasm:true,radius:1.5})
});
add('the-soul-lantern-shepherd',3,{
 A:[R(40),WO('trapDetonate',{target:'self',subtype:'freeze',radius:8})],
 W:WO('extinguishArea',{target:'self',nonMagicalOnly:true,radius:2.5})
});
// Possession moves the actual hostile in the intended aim direction,
// with physical collision and existing forced-movement immunity.
add('the-soul-lantern-shepherd',9,{A:V('move',10,'foe')});
// The linked living NPC echoes a real owned thrall contact with its own
// equipped-weapon windup, not a forced player input or fake free damage.
add('the-choir-master-of-the-damned',1,{A:choirBond('echo')});
add('cipher-weaver',4,{F:B('maxDamageDie',1)});
// A chandelier is one paid, visibly falling physical construct; damage,
// restraint, height and aftermath ward merge into that single impact.
add('the-glassblower',10,{
 E:WO('glassChandelier',{restrain:true}),
 A:WO('glassChandelier',{height:6}),
 F:WO('glassChandelier',{damage:true,dice:[4,6]}),
 W:WO('glassChandelier',{ward:true})
});
// Wick eyes and tethers are actual owned, time-limited entities/links.
// Shared sight and marked contact are viewer/party scoped, never a raw
// wall-visibility reveal for unrelated players.
add('the-soul-lantern-shepherd',1,{
 A:[R(60),WO('summon',{subtype:'wick-eye',target:'point',duration:30,distance:12})],
 F:[{op:'coreWickLink',target:'foe',duration:6},mark({scope:'party',markDice:[1,6]})],
 W:[R(30),{op:'wickReveal',target:'self',duration:6}]
});
// A dispelled Earth ward loses only real magical terrain; its remaining
// paid mana becomes a finite, once-consumable refund credit.
// Purge Boil consumes a real owned thrall and restores its corpse once.
add('cipher-weaver',7,{
 E:WO('wardDispel',{radius:1.5}),
 A:[{op:'tempo',factor:.5},WO('wardDispel',{radius:1.5,quick:true})],
 W:WO('wardAbsorb',{target:'self'})
});
add('the-bile-vicar-blood-bellows',5,{
 E:WO('thrallBurst',{push:2}),
 A:[R(40),WO('thrallBurst')],
 F:WO('thrallBurst',{damage:true,dice:[2,6],burstRadius:1.5})
});
// A living willing NPC is physically pulled, with a transient movement
// lease. Earth protection exists only during the actual motion; Air extends
// the base pull; Water clears the named restraints after a real yank.
const threadYank=(opts={})=>({op:'threadYank',target:'ally',distance:3,duration:6,...opts});
add('the-shadow-puppeteer',2,{
 E:[R(20),threadYank({armor:true})],
 A:[R(30),threadYank({distance:5,radius:6,noOA:true})],
 F:[R(20),threadYank({edge:true})],
 W:[R(20),threadYank({cleanse:true})]
});
// Radiant brand both damages and binds the actual debtor identity.
add('the-debt-collector',2,{F:[mark(),D(1,6,'radiant')]});
// Persistent visible heat is attached to the same actually held weapon;
// only real hostile damage contact transfers its burn. Parry AC translates
// to protection while the real guard stance is held.
add('kiln-breaker',2,{F:{op:'weaponHeat',target:'self',duration:6}});
add('bellfounder',6,{E:{...B('physicalDR',3),condition:{who:'self',guarding:true},arm:true}});
add('salt-marsh-ferryman',5,{E:{...B('physicalDR',2),condition:{who:'self',guarding:true},arm:true}});
add('iron-lung-diver',7,{E:{...B('armor',2),untilHit:true},A:{op:'bonusPatch',target:'self'}});
// Corpses have a real selected identity. All four elements share the same
// body, and reanimation, movement, lunge and interception occur on it.
const puppetAction=mode=>[R(30),{op:'puppetAction',target:'self',mode}];
add('the-shadow-puppeteer',1,{
 E:puppetAction('shield'),A:puppetAction('move'),
 F:puppetAction('lunge'),W:puppetAction('raise')
});
add('the-shadow-puppeteer',4,{A:puppetAction('swap')});
// Native movement costs are removed only on the actual named terrain,
// never allowing passage through impassable ground or walls.
add('salt-marsh-ferryman',3,{A:{op:'swimMode',target:'self'}});
add('iron-lung-diver',1,{A:B('ignoreWaterSlow',1)});
add('iron-lung-diver',3,{A:B('underwaterPace',1,'self',60),W:B('flowResist',.5,'self',60)});
add('cartographer-of-ruin',2,{A:B('ignoreSlopeSlow',1)});
// Bone chassis modifications affect an actual owned assembled platform;
// only boarded riders receive its cover, driver pace or shared damage.
add('the-ossuary-palanquin-bearer',1,{
 E:WO('chassisUpgrade',{upgrade:'cover',target:'point'}),
 A:WO('chassisUpgrade',{upgrade:'fullSpeed',target:'point'}),
 W:WO('chassisUpgrade',{upgrade:'splitDamage',target:'point'})
});
// A genuine observed target may be followed through a wall by the scoped
// tracker. The Hunter bonus marks actual contact without revealing extra
// through-wall positions when Earth has not been purchased.
add('chimney-soot-augur',3,{
 E:WO('trailTrack',{target:'self',stone:true}),
 A:WO('trailTrack',{target:'self',full:true}),
 F:mark({markDice:[1,4]}),W:WO('trailMask',{target:'self',scent:true})
});
// Ventriloquist Dummy is a single real, short-lived owned puppet. The
// selected elements arm its actual interception, legal swap, explosion or
// post-swap cleanse; all share one entity rather than independent dummies.
const decoyAction=mode=>[R(30),{op:'decoyAction',target:'self',mode}];
add('the-shadow-puppeteer',9,{
 E:decoyAction('shield'),A:decoyAction('swap'),
 F:decoyAction('blast'),W:decoyAction('cleanse')
});
// Explicit named sonic/shrapnel blasts have a small intrinsic 1d4 physical
// effect when only Air was purchased. Selected Fire damage replaces this
// fallback rather than receiving a duplicate unpurchased bonus.
add('bellfounder',10,{E:[S('deaf','foes',1,6,{radius:2.5}),S('prone','foes',1,6,{radius:2.5})],A:[
 {...R(30),base:D(1,4,'thunder','foes',{radius:6})},
 {op:'tempo',factor:.5},{op:'areaModifier',targetOp:'status',bonusRadius:3.5}
]});
add('kiln-breaker',5,{
 A:{...R(15,false,true),base:D(1,4,'shrapnel','foes')},
 F:D(1,8,'shrapnel','foes')
});
add('funeral-mourner',1,{
 A:{...R(30,false,true),base:D(1,4,'thunder','foes')},
 F:D(1,6,['thunder','psychic'],'foes')
});
// Trample drives the actual owned platform over a safe trajectory, and
// deals its extra d8 only to genuine swept hostile contacts.
add('the-ossuary-palanquin-bearer',1,{F:WO('chassisCharge',{dice:[1,8],target:'point'})});
// Tandem requires a real willing allied NPC weapon windup, a real selected
// body on the opposite side, and genuine paired contact. Positional pin,
// damage bonus and healing never fire merely because the spell was cast.
const tandemAction=mode=>[R(30),{op:'tandemAction',target:'self',mode}];
add('the-shadow-puppeteer',7,{
 E:tandemAction('pin'),A:tandemAction('echo'),
 F:tandemAction('bonus'),W:tandemAction('heal')
});
// Intrinsic named delivery is inserted only if the purchased delivery of
// that kind is absent. The upgraded Fire projectile/pressure damage or Air
// long pull is never duplicated. Receipt-based healing uses actual HP dealt.
add('bellfounder',9,{A:{...CH(2),baseActions:[{op:'classProjectile',target:'foe',dice:[1,4],damageType:'thunder'}]}});
add('toll-bridge-warden',5,{E:{...S('root'),requiresOp:'pull',afterPull:true,baseActions:[V('pull',5,'foe')]}});
add('salt-marsh-ferryman',10,{W:{op:'healDamage',target:'self',factor:.5,baseActions:[V('pull',5,'foe'),D(1,4,'bludgeon')]}});
// An echo scan is a real action even if no concealed foe is present.
// An empty result does not fabricate a mark or silently reveal a player.
add('the-soul-lantern-shepherd',5,{A:[R(30),WO('revealHidden',{target:'self',radius:6,allowEmpty:true})]});
// Limb-Lock binds the actual target identity and real held equipment;
// stealing uses the same compatible free-hand authority and provenance.
const threadLock=(mode,target='foe')=>[R(30),{op:'threadLock',target,mode,duration:6}];
add('the-shadow-puppeteer',5,{
 E:threadLock('restrain'),A:threadLock('reaction','self'),
 F:threadLock('bleed'),W:threadLock('steal')
});
// A real hostile NPC loses aggression towards the counselor/party until
// the short identity-bound calm expires or a real hit breaks it.
add('chimney-soot-augur',9,{W:{op:'calm',target:'foe',duration:6}});
// Literal status/typed-resistance conversions. The unspecified reduction
// follows the documented half-healing convention in Garnish Wages; 'rot'
// is necrotic damage, not an invented separate condition. Save proficiency
// translates to +2 on the two actual opposed SPECIAL checks.
add('debt-collector-cantor',6,{E:S('healBlock','foe',.5)});
add('plague-bell-sexton',3,{F:[R(15,false,true),D(1,6,'acid','foes')]});
add('reliquary-appraiser',5,{E:[B('resist:acid',.5),B('resist:necrotic',.5)]});
add('plague-bell-sexton',8,{E:[B('save:endurance',2),B('save:perception',2)]});
// Actual core receipts: settlement debt, stored balance and a genuine
// block, respectively; unpaid enemy debt remains tied to identity.
add('the-debt-collector',3,{E:{op:'coreForeclose',mode:'prone',target:'foe'}});
add('the-debt-collector',6,{E:{op:'coreEscrow',target:'self'}});
add('the-bell-ringer-campanologist',2,{W:{op:'coreResonanceGuard',target:'self'}});
add('the-debt-collector',9,{
 E:{op:'corePenalty',target:'foe',mode:'armor'},
 A:{op:'corePenalty',target:'foe',mode:'turn'},
 F:{op:'corePenalty',target:'foe',mode:'burn'}
});
// Fire is a genuine moving magical bolt; damage occurs on collision,
// never instantaneously and never on a target behind solid cover.
add('lantern-snuffer',1,{F:{op:'classProjectile',target:'foe',dice:[1,4],damageType:'fire'},W:{op:'snuffMagic',target:'self'}});
// Actual bone construct and physical pilot seat, next genuine gauntlet
// strike, and repair targeted at the same selected owned rig.
add('the-phylactery-artificer',6,{
 A:WO('rigUpgrade',{upgrade:'pilot',target:'point'}),
 F:WO('rigUpgrade',{upgrade:'slam',target:'point'}),
 W:WO('minionHeal',{target:'point',subtype:'bone-golem',dice:[2,6]})
});
// Named craftable thrown props are paid, individually held and physically
// launched; the planner merges upgrades into one object/custody chain.
const propThrow=(item,opts={})=>({op:'throwItem',target:'foe',source:'raw',item,...opts});
add('cart-wright-ravager',8,{
 E:propThrow('classHubcap',{aimPart:'head',contactOnly:true,impact:[S('stagger','foe',1,6,{contact:true,headshot:true})]}),
 A:propThrow('classHubcap',{ricochet:1,contactOnly:true}),
 F:propThrow('classHubcap',{dice:[1,8],damageType:'slashing'}),
 W:propThrow('classHubcap',{return:true,contactOnly:true})
});
add('rooftop-laundry-runner',4,{
 E:propThrow('classClothespin',{contactOnly:true,impact:[{op:'cloakPin',target:'foe',contact:true}]}),
 A:[R(20),propThrow('classClothespin',{contactOnly:true})],
 F:propThrow('classClothespin',{dice:[1,4],damageType:'piercing'}),
 W:propThrow('classClothespin',{contactOnly:true,impact:[{op:'pinJam',target:'foe',contact:true}]})
});
add('the-cartographer',3,{
 E:propThrow('classShadowQuill',{contactOnly:true,impact:[S('root','foe',1,6,{contact:true})]}),
 A:[R(30),propThrow('classShadowQuill',{contactOnly:true})],
 F:propThrow('classShadowQuill',{dice:[1,6],damageType:['necrotic','piercing']}),
 W:propThrow('classShadowQuill',{contactOnly:true,impact:[{op:'teleportAnchor',target:'foe',contact:true,duration:6}]})
});
// One real Soul Charge pays for the selected owned turret deployment
// and its independent learned upgrades; Air alone deploys without firing.
add('the-phylactery-artificer',4,{
 E:WO('necroTurret',{upgrade:'cover'}),
 A:[R(30),fast(WO('necroTurret',{upgrade:'deploy'}))],
 F:WO('necroTurret',{upgrade:'bolt'}),
 W:WO('necroTurret',{upgrade:'saves'})
});
// The highest actual recorded debtor is used for the audit's safe
// teleport; the healing redistributes one conserved payout budget.
add('the-debt-collector',10,{
 A:[R(60),{op:'coreAuditTeleport',target:'self'}],
 F:{op:'propSwing',target:'self',item:'classSealGavel',reach:1.15,effects:[D(3,6,'bludgeon')]},
 W:{op:'coreAuditHeal',target:'self'}
});
// Wither touch, caster-only sonic feedback, and a genuine blocked-contact
// riposte. The feedback cannot damage a mundane actor; the riposte never
// fires from a cast alone, empty air or an unblocked strike.
add('debt-collector-cantor',6,{F:D(1,6,'necrotic')});
add('the-bell-ringer-campanologist',3,{F:D(2,6,'thunder','foe',{condition:{magicUser:true}})});
add('the-bell-ringer-campanologist',2,{F:Y('block',[D(1,8,'thunder')],'self',false)});
// The ward is a real one-contact lethal prevention on the selected ally,
 // not a fictitious death-save roll or a permanent resurrection grant.
add('plague-bell-sexton',4,{E:SURV('ally')});
// Rot Toll transfers no more than HP actually drained from its victim;
 // the selected Fire die replaces the intrinsic 1d4 only when purchased.
add('plague-bell-sexton',5,{W:{op:'healDamage',target:'self',factor:1,baseActions:[D(1,4,'necrotic')]}});
// Actual transferred condition identity/duration and debt logging.
add('the-debt-collector',4,{
 E:{op:'coreDebtTransfer',target:'self',mode:'shift'},
 A:{op:'coreDebtTransfer',target:'self',mode:'bounce'},
 W:{op:'coreDebtTransfer',target:'self',mode:'log'}
});
// One paid Soul Charge overclocks an actual owned construct and nearby
// ally; pace/immunity/burst attach to those identities and real contacts.
add('the-phylactery-artificer',7,{
 E:WO('overclock',{upgrade:'immune'}),
 A:WO('overclock',{upgrade:'pace'}),
 F:WO('overclock',{upgrade:'damage'})
});
// Actual bounded detection (never through physical walls) and heavy ash
// concealment using the authoritative visible, occluding smoke field.
add('iron-lung-diver',8,{E:B('detectHidden',2.5),W:B('murkVision',1,'self',60)});
add('kiln-breaker',9,{E:veil('smoke',{radius:2.5,cover:true}),F:{op:'classProjectile',target:'foe',dice:[1,4],damageType:'fire',speed:7,impact:[{op:'suffocatingEmber',target:'foe'}]}});
// Choke Pin Water establishes an actual enemy-only slowing zone. Air
// expands the real trap radius by one tile; without a deployed zone it
// is explicitly a dependent modifier, not an invented slowing spell.
add('cartographer-of-ruin',6,{
 A:{op:'areaModifier',targetOp:'world',action:'trapPlace',bonusRadius:1,requiresOp:'world:trapPlace'},
 W:WO('trapPlace',{subtype:'slowZone',radius:1,duration:6})
});
// Actual opposed/class die rolls, not fabricated attack outcomes. The
// scoped armor adaptations reduce incoming weapon force only on real
// eligible contacts; crit-range buffs never turn a miss into a hit.
add('the-grave-robber-gambler',8,{E:B('lowerNextRoll',1,'foe')});
add('coin-flip-arbiter',7,{W:B('healDiceBonus',1)});
const parityLease=mode=>({op:'parityLease',mode,target:'self',duration:6});
add('cipher-weaver',9,{
 E:parityLease('armor'),A:parityLease('speed'),
 F:parityLease('matchingDamage'),W:parityLease('healing')
});
add('debt-collector-cantor',6,{W:{...DISPEL(true),shieldOnly:true}});
add('kiln-breaker',4,{E:B('armorRanged',2),A:{op:'sinteredSidestep',target:'self',duration:6}});
add('cartographer-of-ruin',7,{E:B('armorRanged',3)});
add('the-bell-ringer-campanologist',2,{E:B('armorWeapon',3)});
add('reliquary-appraiser',2,{F:B('critRange',19)});
add('the-soul-lantern-shepherd',4,{
 F:[B('rangedCritRange',19),{...Y('crit',[D(1,6,'piercing')],'self',false),filter:'ranged'}]
});
// Recovery never buys extra SPECIAL nodes or fabricates combat turns:
// each credit or slot refresh applies to actual learned class cooldowns.
add('debt-collector-cantor',7,{W:{op:'coreRecoveryPoint',target:'self'}});
add('the-grave-robber-gambler',8,{W:{op:'coreRecoveryPoint',target:'self'}});
add('the-debt-collector',9,{W:{op:'coreDebtPointArmed',target:'foe'}});
add('cipher-weaver',10,{W:{op:'refreshSlots',kind:'spell',target:'self'}});
add('the-bell-ringer-campanologist',10,{W:{op:'refreshSlots',target:'allies',all:true,radius:6,partyOnly:true}});
add('the-choir-master-of-the-damned',6,{W:{op:'refreshSlots',target:'self',kind:'spell',maxElements:1}});
// Thrall-specific armor, terrain traversal, physical retaliatory bite and
// one lethal ward apply to actual live owned minions, never generic foes.
add('the-bile-vicar-blood-bellows',4,{
 E:WO('rigor',{upgrade:'armor',target:'self'}),
 A:WO('rigor',{upgrade:'terrain',target:'self'}),
 F:WO('rigor',{upgrade:'bite',target:'self'}),
 W:WO('rigor',{upgrade:'survive',target:'self'})
});
// The leech swarm retains a real enemy identity, jumps after actual
// death, applies true periodic bleed, and distributes only realized
// allied/caster bleed HP loss as finite party recovery.
add('the-bile-vicar-blood-bellows',6,{
 E:WO('leech',{upgrade:'slow',target:'foe'}),
 A:WO('leech',{upgrade:'jump',target:'foe'}),
 F:WO('leech',{upgrade:'bleed',target:'foe'}),
 W:WO('leech',{upgrade:'heal',target:'foe'})
});
// Actual in-flight projectile contact protection covers both physical
// missiles and magical moving shots; ordinary spells/melee are unchanged.
add('bell-wire-surveyor',7,{E:B('armorProjectile',3)});
// Conditional skills read actual immersion, recognized hostile sight and
// wildlife taxonomy. Prone/low HP protection keeps a single OR-gated lease.
add('salt-marsh-ferryman',9,{W:{op:'shield',dice:[2,6],target:'self',condition:{water:true}}});
add('salt-marsh-ferryman',9,{E:{op:'mudArmor',target:'self'},A:{op:'siltHide',target:'self'},F:propThrow('wetDirt',{aimPart:'head',contactOnly:true,impact:[{op:'mudSeal',target:'foe',contact:true,headshot:true}]})});
add('lantern-snuffer',10,{W:{...H(1,8),condition:{hidden:true}}});
add('stray-dog-vagabond',4,{E:{op:'calm',target:'foe',duration:6,condition:{beast:true}}});
add('the-grave-robber-gambler',9,{
 E:{...B('armor',4),arm:true,condition:{any:[{hpBelow:.5},{status:'prone'}]}}
});
add('the-grave-robber-gambler',9,{W:{op:'areaAvoid',target:'self',mode:'guaranteed'}});
add('lantern-snuffer',8,{E:{op:'areaAvoid',target:'self',mode:'agility'}});
// One merged real gas cloud carries independent purchased effects.
add('the-bile-vicar-blood-bellows',3,{
 E:WO('miasma',{upgrade:'disadvantage'}),
 A:WO('miasma',{upgrade:'mobility'}),
 F:WO('miasma',{upgrade:'damage'}),
 W:WO('miasma',{upgrade:'immune'})
});
// Refund only a real blocked paid class spell cooldown, never a miss.
add('cipher-weaver',1,{W:{op:'corePadArm',target:'self'}});
// One conserved current-HP pool is redistributed within the real party.
add('debt-collector-cantor',10,{W:{op:'redistributeHP',target:'self',radius:4,partyOnly:true}});
// Reactions restore/extend only real consumed contact-triggered leases;
// no free extra ordinary attack, fabricated roll, or unpaid coin token.
add('bellfounder',6,{A:{op:'reactionExtra',target:'self',amount:1,duration:6}});
add('bellfounder',8,{W:{op:'reactionRefresh',target:'self',count:1}});
add('bellfounder',10,{W:{op:'coinReaction',mode:'rerollSave',requireFlip:false,target:'allies',radius:6,duration:6}});
add('clockwork-taxidermist',9,{A:{op:'reactionExtra',target:'self',amount:1,duration:6}});
add('the-choir-master-of-the-damned',6,{A:{op:'reactionRefresh',target:'ally',count:1}});
add('the-shadow-puppeteer',10,{W:{op:'reactionRefresh',target:'allies',count:99}});
// Real prone recovery moves up to five feet only after standing.
add('plague-bell-sexton',1,{A:{op:'standStep',target:'self',distance:1,condition:{status:'prone'}}});
// Persistent real blood slick and separately paid ignition.
add('the-bile-vicar-blood-bellows',9,{
 E:WO('ichor',{upgrade:'root'}),F:WO('ichor',{upgrade:'ignite'})
});
// Equalize a real party's conserved health; only the separately specified
// 2d8 actual healing budget adds HP, crimson nova hits actual nearby foes.
add('the-bile-vicar-blood-bellows',10,{
 F:WO('immortalNova',{target:'self'}),W:WO('immortalEqualize',{target:'self'})
});
// Failed save reroll spends exactly five actual HP, only if survivable.
add('the-bile-vicar-blood-bellows',8,{W:{op:'coinReaction',mode:'rerollSave',requireFlip:false,hpCost:5,target:'self',duration:6}});
// A dash needs actual smoke along its clear movement path; the Earth
// variant can establish that smoke in the same learned cast.
add('bellfounder',7,{A:{op:'smokeDash',target:'self',distance:3}});
add('plague-bell-sexton',8,{F:Y('saveFail',[D(1,4,'necrotic')],'self',false)});
// Actual item custody and gear damage require real equipped inventory.
add('debt-collector-cantor',3,{
 A:[R(15),{op:'collateralAction',mode:'take',target:'foe'}],
 F:{op:'collateralAction',mode:'burn',target:'foe',dice:[1,6]},
 W:{op:'collateralAction',mode:'ward',target:'self'}
});
add('the-debt-collector',8,{
 A:{op:'collateralAction',mode:'seize',target:'foe'},
 F:{op:'collateralAction',mode:'shield',target:'foe'},
 W:{op:'collateralAction',mode:'armor',target:'self'}
});
add('lantern-snuffer',3,{W:{op:'collateralAction',mode:'light',target:'foe'}});
add('reliquary-appraiser',9,{
 E:{op:'collateralAction',mode:'strip',target:'foe'},
 F:{op:'collateralAction',mode:'break',target:'foe'}
});
// Owned graft armor/guard responds to actual incoming contact, never
// arbitrary targets; thorns and immunity are graft-specific leases.
add('the-taxidermist-scavenger-weaver',4,{
 E:WO('graftArmor',{upgrade:'armor'}),A:WO('graftArmor',{upgrade:'guard'}),
 F:WO('graftArmor',{upgrade:'thorns'}),W:WO('graftArmor',{upgrade:'immune'})
});
// Actual lethal contact protects existing loot; bonus find is a bounded
// chance of one normal resource already present in the hostile's loot.
add('reliquary-appraiser',2,{W:B('preserveLoot',1)});
add('reliquary-appraiser',9,{A:B('sleightBonus',2,'self',12),W:B('lootFind',.25,'self',12)});
// Incoming knockback resistance is partial and never affects pulls.
// Acoustic immunity applies only to explicitly authored sonic movement.
add('bellfounder',1,{E:B('knockbackResist',.5)});
add('salt-marsh-ferryman',7,{E:B('immune:pushPull',1),A:{op:'mireRoot',target:'self'},W:{op:'mireRescue',target:'ally'}});
add('the-bell-ringer-campanologist',1,{E:{...V('push',10,'foes'),sourceType:'thunder'}});
add('the-bell-ringer-campanologist',6,{
 A:[B('immune:acousticMove',1),B('immune:acousticSlow',1)]
});
add('clockwork-taxidermist',8,{E:B('immune:flank',1)});
// Actual hitched cart travels through collision-safe swept contacts,
// each genuine foe once; healing derives from those actual contacts.
const cartCharge=(family,upgrade)=>WO('cartCharge',{family,upgrade,target:'self'});
add('cart-wright-ravager',9,{
 A:cartCharge('rut','travel'),F:cartCharge('rut','damage'),W:cartCharge('rut','terrain')
});
add('cart-wright-ravager',10,{
 E:cartCharge('juggernaut','prone'),A:cartCharge('juggernaut','speed'),
 F:cartCharge('juggernaut','damage'),W:cartCharge('juggernaut','heal')
});
// Intrinsic caustic/psychic/necrotic delivery is the bounded named d4
// fallback only without authored Fire damage; the actual geometry follows
// Air's cone/radial reach rather than hitting a generic nearest foe.
add('plague-bell-sexton',3,{
 A:{...R(15,false,true),baseActions:[D(1,4,'acid','foes')]},
 F:D(1,6,'acid','foes',{cone:true})
});
add('debt-collector-cantor',10,{
 A:[{...R(20),baseActions:[D(1,4,'psychic','foes',{radius:2.5})]},
  {op:'areaModifier',targetOp:'damage',bonusRadius:1.5},
  {op:'areaModifier',targetOp:'buff',bonusRadius:1.5}],
 F:D(2,6,'psychic','foes',{radius:2.5})
});
add('funeral-mourner',10,{
 A:[{...R(30),baseActions:[D(1,4,'necrotic','foes',{radius:2.5})]},
  {op:'areaModifier',targetOp:'damage',bonusRadius:3.5}],
 F:D(2,6,'necrotic','foes',{radius:2.5})
});
// Siphon at range transfers only HP actually drained; a bought wither
// upgrade replaces the small intrinsic attack, not adding free damage.
const rangedSiphon=[R(30),{op:'healDamage',target:'self',factor:1,baseActions:[D(1,4,'necrotic')]}];
add('debt-collector-cantor',6,{A:rangedSiphon});
add('the-debt-collector',7,{A:rangedSiphon});
// Movement punishment requires a genuine authoritative position change.
add('town-crier-herald',5,{A:{op:'classEventTrigger',target:'self',trigger:'edictMotion'},F:{op:'motionPunish',target:'foe',damageType:'psychic',dice:[1,4],duration:6}});
// Atomic legal exchange of two distinct nearby allies, preserving
// actor identities, equipment and obstacles.
add('town-crier-herald',6,{A:{op:'swapAllies',target:'self',distance:2}});
add('cartographer-of-ruin',1,{W:{op:'swapAllies',target:'self',distance:2}});
// Named horn's Air cone has one actual d4 thunder delivery; the Fire
// d8 replaces rather than stacking the intrinsic fallback.
add('town-crier-herald',4,{
 A:{...R(60,false,true),baseActions:[D(1,4,'thunder','foes')]},
 F:D(1,8,'thunder','foes',{cone:true})
});
// Tailgate uses actual cart geometry as mobile protection, and physical
// bash contact only through an equipped, hitched cart.
add('cart-wright-ravager',6,{
 E:cartCharge('tailgate','armor'),A:cartCharge('tailgate','mobile'),
 F:cartCharge('tailgate','damage'),W:cartCharge('tailgate','cover')
});
//Courier delivers actual carried supplies, respecting party consent,
 //inventory space and single custody; no fabricated potion or loot.
add('the-courier-post-rider',2,{E:{op:'courierBurden',target:'foe'},A:{op:'courierSlip',target:'self'},F:{op:'courierOrb',target:'foe'},W:{op:'courierDelivery',target:'self',mode:'potion',radius:3}});
add('the-courier-post-rider',6,{F:{...PG('reflect','ranged'),returnDice:[1,8]},W:{op:'courierRedirect',target:'self'}});
add('the-courier-post-rider',5,{W:B('fatigueWard',2)});
add('the-courier-post-rider',8,{A:{op:'slipstream',target:'self',mode:'ally'},F:{op:'slipstream',target:'self',mode:'sonic'}});
add('the-courier-post-rider',9,{W:{op:'priorityReset',target:'foe'}});
add('the-courier-post-rider',10,{E:{op:'blitzDash',target:'self',mode:'evade'},A:{op:'blitzDash',target:'self',mode:'phase'},F:{op:'blitzDash',target:'self',mode:'strike'}});
add('the-courier-post-rider',10,{W:{op:'courierDelivery',target:'self',mode:'three',radius:6}});
// Actual scoped damage-resistance/visibility defense and one real spell
// launch split. None override physical armor, walls or missed trajectories.
add('the-glassblower',4,{W:B('resistBypass:slashing',1)});
add('cipher-weaver',10,{E:B('magicResistBypass',1)});
add('the-soul-lantern-shepherd',4,{E:B('armorUnseen',2)});
add('cipher-weaver',6,{A:{op:'shotRule',mode:'splitSpell',target:'self',duration:6}});
// Air grants actual walking pace during this selected class channel,
// plus the intrinsic small named delivery if Fire was not purchased.
add('debt-collector-cantor',7,{
 A:{op:'channelMove',target:'self',baseActions:[D(1,4,'psychic')]}
});
add('funeral-mourner',8,{
 A:[R(15,false,true),{op:'channelMove',target:'self',cone:true,baseActions:[D(1,4,'necrotic','foes')]}]
});
// A hand-signed preparation can itself be cast while silenced; one
// subsequent needed channel consumes the actual life-bound lease.
add('cipher-weaver',8,{E:{op:'handSign',target:'self',duration:6}});
// Bone chassis ram contacts actual hostile doors/walls and actors;
// temporary HP uses half the realized swept contact receipts.
add('the-ossuary-palanquin-bearer',9,{
 E:WO('charnelRam',{upgrade:'breach'}),A:WO('charnelRam',{upgrade:'dash'}),
 F:WO('charnelRam',{upgrade:'damage'}),W:WO('charnelRam',{upgrade:'shield'})
});
// Real rescue authority: revive only actual downed party members, heal
// each conscious wounded member once, or grant a true rolled shield on raise.
add('town-crier-herald',10,{W:{op:'massRestore',target:'self',radius:3,restoreDice:[2,8]}});
add('the-bile-vicar-blood-bellows',7,{W:{op:'revive',target:'ally',amount:1,shieldDice:[2,8]}});
// The native sprint exhaustion lease is cleared at its real readiness
// threshold, never arbitrary full stamina; actual HP heal separate.
add('iron-lung-diver',10,{W:[H(2,8),{op:'clearFatigue',target:'self'}]});
// Scope the probe to the selected visible actor and the poison condition.
add('reliquary-appraiser',1,{W:{op:'draftSense',target:'self',mode:'identifyRune'}});
add('reliquary-appraiser',5,{A:{op:'statusInspect',target:'foe',ids:['poison']},W:{op:'neutralizeCurse',target:'allies',partyOnly:true,radius:2}});
// Marrow Brace is physical chassis-specific protection, retaliation
// and actual bounded mount HP regeneration.
add('the-ossuary-palanquin-bearer',4,{
 E:WO('marrow',{upgrade:'immune'}),A:WO('marrow',{upgrade:'brace'}),F:WO('marrow',{upgrade:'retaliate'}),
 W:WO('marrow',{upgrade:'regen'})
});
// Class-only actual downing checks are life-bound; ordinary bleeding-out
// remains unchanged. Party aura is a real nearby living-source receipt.
add('plague-bell-sexton',1,{E:{op:'deathSaveBonus',target:'self',amount:2}});
add('funeral-mourner',5,{E:{op:'deathSaveAura',target:'self',amount:3,radius:3,duration:6}});
add('the-bile-vicar-blood-bellows',7,{E:{op:'deathSaveAura',target:'self',amount:2,radius:3,duration:6}});
add('the-grave-robber-gambler',3,{W:{op:'deathSaveOverride',target:'ally',radius:3}});
// Physical linked skeletal wall, actual shape and sweeping contact.
add('the-ossuary-palanquin-bearer',3,{
 E:WO('phalanx',{upgrade:'form'}),A:WO('phalanx',{upgrade:'advance'}),
 F:WO('phalanx',{upgrade:'thrust'})
});
// Real named paid projectiles: bone and sinew remain physical loose
// items, while sealed pitch/flask stock ruptures at terminal contact.
add('stray-dog-vagabond',6,{A:[R(30,true),propThrow('classBoneToss',{contactOnly:true})]});
add('the-taxidermist-scavenger-weaver',3,{
 E:propThrow('classSinewTether',{contactOnly:true,impact:[{...buffFeet(-10,'foe'),contact:true}]}),
 A:[R(30),propThrow('classSinewTether',{contactOnly:true})],
 F:propThrow('classSinewTether',{dice:[1,6],damageType:'piercing',impact:[S('bleed','foe',1,6)]})
});
const splashThrow=(item,opts={})=>propThrow(item,{contactOnly:true,rupture:opts});
add('lantern-snuffer',9,{
 E:splashThrow('classPitchPot',{slow:true}),A:[R(20,true),splashThrow('classPitchPot')],
 F:splashThrow('classPitchPot',{ignite:true})
});
add('the-taxidermist-scavenger-weaver',8,{
 E:splashThrow('classEmbalmingFlask',{slow:true}),A:[R(20),splashThrow('classEmbalmingFlask')],
 F:splashThrow('classEmbalmingFlask',{ignite:true})
});
add('the-ossuary-palanquin-bearer',3,{W:WO('phalanx',{upgrade:'intercept'})});
// Actual life-bound rescue response or legal rush to a downed ally;
// no automatic stand or healing from the movement alone.
add('funeral-mourner',5,{A:{op:'rescueReaction',target:'self',radius:3,duration:6}});
add('the-bile-vicar-blood-bellows',7,{A:{op:'approachRescue',target:'self',distance:4,radius:4}});
add('plague-bell-sexton',4,{A:{op:'approachRescue',target:'self',distance:3,radius:3}});
// Ground shockwave actual directional cone and true ground-contact
// predicate. Air grants the specified reach; Fire replaces its base die.
const quakeDamage=(sides=4,count=1)=>D(count,sides,'bludgeon','foes',{cone:true,condition:{grounded:true}});
add('bellfounder',5,{
 A:[{...R(15,false,true),baseActions:[quakeDamage()]},{op:'quakeCue',target:'self'}],
 F:[quakeDamage(6,2),{op:'quakeCue',target:'self'}]
});
add('the-ossuary-palanquin-bearer',10,{
 E:WO('fortress',{upgrade:'form'}),A:[R(20),WO('fortress',{upgrade:'teleport'})]
});
// Sanctuary emits genuine periodic radiant harm only into actual undead;
// the small intrinsic Air-only protective ring is DR1, upgraded Earth DR2.
add('bellfounder',4,{
 A:[
  {op:'areaModifier',targetOp:'aura',bonusRadius:2,
   base:aura('allies',[B('physicalDR',1,'ally',.6)],{radius:2.5,interval:.5})},
  {op:'areaModifier',targetOp:'shield',bonusRadius:2}
 ],
 F:aura('foes',[D(1,4,'radiant','foe',{condition:{creature:'undead'}})],{radius:2.5,interval:6})
});
// Every fortress rider who actually consents and has real ammo contributes
// one actual projectile; no virtual volley from empty/uncounted seats.
add('the-ossuary-palanquin-bearer',10,{F:WO('fortress',{upgrade:'volley'})});
// Native fatigue adaptation: one genuinely paid exhaustion event skips
// the sprint readiness lock, never refunds the consumed stamina.
add('toll-bridge-warden',8,{W:B('fatigueWard',1)});
add('salt-marsh-ferryman',6,{E:B('forcedMarchWard',1,'self',60),W:B('fatigueWard',1)});
add('the-courier-post-rider',1,{W:B('dashTerrain',1)});
// Real class-only opportunity and opposed grapple authority. These
// leases operate on actual grip identities, not unrelated root debuffs.
add('toll-bridge-warden',1,{E:{op:'opportunityGrip',target:'self',duration:6}});
const escapeGrip=(target='self',mode)=>({op:'escapeGrapple',target,...(mode?{mode}:{})});
add('salt-marsh-ferryman',1,{A:escapeGrip()});
add('iron-lung-diver',5,{E:escapeGrip()});
add('iron-lung-diver',9,{
 E:{op:'grappleRestrain',target:'foe'},
 A:{op:'grapple',target:'foe',save:{stat:'strength'}},
 F:D(2,6,'bludgeon','foe',{condition:{grappledBySource:true}})
});
add('rooftop-laundry-runner',6,{E:escapeGrip()});
add('stray-dog-vagabond',9,{A:escapeGrip()});
add('stray-dog-vagabond',6,{W:escapeGrip('foe','source')});
add('the-choir-master-of-the-damned',4,{E:B('immune:grapple',1)});
add('kiln-breaker',9,{A:B('immune:opportunity',1)});
add('funeral-mourner',2,{A:{op:'veilPass',target:'self'},W:B('immune:opportunity',1)});
add('lantern-snuffer',8,{W:B('immune:opportunity',1)});
add('the-courier-post-rider',8,{E:B('armorOpportunity',2)});
// A genuine paid glass lance either remains a recoverable needle or
// shatters on terminal collision; Water transfers that one glass into
// the actual shard hazard, never creating or charging a second unit.
add('the-glassblower',1,{
 E:propThrow('classGlassLance',{contactOnly:true,rupture:{shatter:true},impact:[{...V('push',5,'foe'),contact:true}]}),
 A:[R(60),propThrow('classGlassLance',{contactOnly:true})],
 F:propThrow('classGlassLance',{dice:[1,8],damageType:'piercing',rupture:{shatter:true}}),
 W:propThrow('classGlassLance',{contactOnly:true,rupture:{shatter:true,glassTile:true}})
});
add('rooftop-laundry-runner',8,{A:[B('immune:opportunity',1),V('move',15)]});
// Real opportunity scope and actual stamina loss on a live caster grip.
add('town-crier-herald',2,{A:B('immune:opportunity',1)});
add('iron-lung-diver',9,{W:{op:'stamina',target:'foe',amount:-5,condition:{grappledBySource:true}}});
add('the-ossuary-palanquin-bearer',10,{W:WO('fortress',{upgrade:'repair'})});
// Named held implements have one real wind-up, swept contact and custody.
const propSwing=(item,opts={})=>({op:'propSwing',target:'self',item,...opts});
add('rooftop-laundry-runner',2,{
 E:propSwing('classSheetWhip',{reach:1.2,effects:[S('blind','foe')]}),
 A:propSwing('classSheetWhip',{reach:2}),
 F:propSwing('classSheetWhip',{reach:1.2,effects:[D(1,6,'slashing')]}),
 W:propSwing('classSheetWhip',{reach:1.2,effects:[DISARM()]})
});
add('the-cartographer',4,{
 E:propSwing('classCompassFlail',{reach:1.5,effects:[V('push',10,'foe')]}),
 A:propSwing('classCompassFlail',{reach:3.5}),
 F:propSwing('classCompassFlail',{reach:1.5,effects:[{...D(1,8,'bludgeon'),edge:true}]}),
 W:propSwing('classCompassFlail',{reach:1.5,effects:[{op:'approach',target:'self'}]})
});
add('the-bell-ringer-campanologist',1,{
 E:propSwing('classBronzeBell',{reach:1.2,effects:[{...V('push',10,'foe'),sourceType:'thunder'}]}),
 A:propSwing('classBronzeBell',{reach:2.2}),
 F:propSwing('classBronzeBell',{reach:1.2,effects:[D(1,6,'thunder'),{op:'resonanceHit',target:'self'}]})
});
add('the-bell-ringer-campanologist',4,{A:{op:'harmonyFollow',target:'self'},W:{op:'harmonyShatter',target:'foe'}});
add('the-bell-ringer-campanologist',1,{W:B('ownSonic',1,'self',18)});
add('the-bell-ringer-campanologist',6,{F:{op:'dampenedStore',target:'self'}});
add('the-bell-ringer-campanologist',7,{F:{op:'seismicWave',target:'self'}});
add('the-bell-ringer-campanologist',9,{E:{op:'echoRing',target:'self'},A:{op:'echoWave',target:'self',mode:'bounce'},F:{op:'echoWave',target:'self',mode:'double'},W:{op:'echoExtend',target:'self'}});
add('the-bell-ringer-campanologist',10,{A:{op:'catWave',target:'self'}});
add('the-bell-ringer-campanologist',5,{
 A:propSwing('classSwingingCenser',{reach:3}),
 F:propSwing('classSwingingCenser',{reach:1.6,effects:[D(1,6,'fire')]})
});
// Actual grip lifecycle authority by combat runtime.
add('toll-bridge-warden',1,{F:{op:'gripBleed',target:'self',dice:[1,4]}});
add('toll-bridge-warden',4,{F:{op:'gripCrush',target:'foe',dice:[1,4],duration:12.1},W:{op:'gripHealEscape',target:'foe',dice:[1,4],duration:12.1}});
add('toll-bridge-warden',9,{A:{op:'grapple',target:'foe',attempts:2,save:{stat:'strength'}}});
add('cartographer-of-ruin',8,{
 E:WO('stonePillar',{mode:'raise'}),A:[R(30),WO('stonePillar',{mode:'range'})],
 F:WO('stonePillar',{mode:'topple'}),W:WO('stonePillar',{mode:'opaque'})
});
add('the-ossuary-palanquin-bearer',6,{
 E:propSwing('classBoneChain',{reach:1.5,effects:[{op:'chainGrip',target:'foe',restrain:true}]}),
 A:propSwing('classBoneChain',{reach:4.5}),
 F:propSwing('classBoneChain',{reach:1.5,effects:[{op:'chainGrip',target:'foe',dice:[1,6]}]}),
 W:propSwing('classBoneChain',{reach:1.5,effects:[{op:'chainAllyPull',target:'foe'}]})
});
add('cart-wright-ravager',4,{E:B('grappleShove',2),A:B('ignoreLoadSlow',1),F:WO('cartCharge',{family:'load',upgrade:'damage',target:'self'})});
add('toll-bridge-warden',4,{E:{op:'grappleLarge',target:'foe',save:{stat:'strength'}},A:{op:'gripDrag',target:'foe',duration:12.1}});
add('cartographer-of-ruin',6,{
 E:WO('trapPlace',{subtype:'choke',radius:1,stop:true}),
 A:WO('trapPlace',{subtype:'choke',radius:2,alarm:true}),
 F:WO('trapPlace',{subtype:'choke',radius:1,damage:true,dice:[1,6]}),
 W:WO('trapPlace',{subtype:'choke',radius:1,slow:true})
});
add('cart-wright-ravager',3,{A:WO('wheelChock',{mode:'reaction'}),F:WO('wheelChock',{mode:'trip'}),W:{op:'cartStabilize',target:'self'}});
add('toll-bridge-warden',1,{A:{op:'opportunityChain',target:'self',duration:6}});
add('the-courier-post-rider',3,{
 E:propSwing('classMailbag',{reach:1.15,effects:[S('stagger'),S('prone')]}),
 A:propSwing('classMailbag',{reach:1.15,fast:true}),
 F:propSwing('classMailbag',{reach:1.15,effects:[D(1,8,'bludgeon')]}),
 W:{op:'mailbagFree',target:'self'}
});
// Hull Knock is an actual acoustic signal and bounded party-location pulse.
add('iron-lung-diver',6,{
 E:{op:'hullKnock',target:'self',mode:'interrupt',radius:2.5},
 A:{op:'hullKnock',target:'self',mode:'signal',radius:20},
 F:{op:'hullKnock',target:'self',mode:'shatter',radius:2.5,dice:[1,8]},
 W:{op:'hullKnock',target:'self',mode:'locate',radius:6}
});
const initiative=(amount,target='self',opts={})=>({op:'openingInitiative',target,amount,duration:18,...opts});
add('bellfounder',8,{A:initiative(2)});
add('town-crier-herald',1,{E:{...B('immune:surprise',1,'allies',18),partyOnly:true},A:initiative(4,'allies',{partyOnly:true}),F:{op:'openingEdge',target:'allies',dice:[1,4],duration:18,partyOnly:true}});
add('coin-flip-arbiter',2,{E:B('tieFavor',1),A:initiative(0,'self',{tie:true}),F:B('exactACBonus',1),W:B('tieSaveZero',1)});
add('coin-flip-arbiter',7,{A:initiative(1),F:B('houseAttackDamage',1)});
add('the-soul-lantern-shepherd',7,{E:{...B('immune:surprise',1,'allies',18),partyOnly:true},A:initiative(3,'allies',{partyOnly:true}),F:{op:'partyCounterShot',target:'self',duration:6}});
add('funeral-mourner',7,{
 E:{op:'ribbonTie',target:'ally',mode:'armor',item:'classBlackRibbon'},
 A:[R(30),{op:'ribbonTie',target:'ally',mode:'attach',item:'classBlackRibbon'}],
 F:{op:'ribbonTie',target:'ally',mode:'thorn',item:'classBlackRibbon'},
 W:{op:'ribbonTie',target:'ally',mode:'shield',item:'classBlackRibbon'}
});
add('plague-bell-sexton',2,{E:WO('digCover',{shape:'trench'}),W:WO('fieldBurial')});
add('the-grave-robber-gambler',7,{E:WO('digCover',{shape:'pit'}),W:WO('unearthCache')});
add('clockwork-taxidermist',4,{
 E:{op:'bellowsExhale',target:'self',mode:'push'},
 A:{op:'bellowsExhale',target:'self',mode:'cone'},
 F:{op:'bellowsExhale',target:'self',mode:'spray',dice:[1,6]},
 W:{op:'bellowsExhale',target:'self',mode:'purge'}
});
add('plague-bell-sexton',6,{F:{op:'coffinRam',target:'self',item:'classCoffinRam',dice:[2,6],reach:1.65}});
add('kiln-breaker',1,{A:{op:'attack',target:'foe',line:'melee',fast:.5,swingCount:1}});
add('kiln-breaker',10,{A:{op:'attack',target:'foe',line:'melee',fullCircle:true,swingCount:1}});
add('cart-wright-ravager',1,{
 E:propSwing('classSpokeClub',{reach:1.15,effects:[S('stagger'),buffFeet(-10,'foe')]}),
 A:propSwing('classSpokeClub',{reach:1.15,agile:true}),
 F:propSwing('classSpokeClub',{reach:1.15,effects:[D(1,6,'piercing')]}),
 W:propSwing('classSpokeClub',{reach:1.15,breakProof:true})
});
add('reliquary-appraiser',10,{
 A:{op:'faultShatter',target:'self',mode:'chain'},
 F:{op:'faultShatter',target:'self',mode:'structure',dice:[3,6]}
});
add('kiln-breaker',7,{A:{op:'followupStrike',target:'self',line:'melee',duration:6}});
add('toll-bridge-warden',10,{
 E:WO('sovereignSpan',{mode:'difficult'}),A:WO('sovereignSpan',{mode:'allyPace'}),
 F:WO('sovereignSpan',{mode:'hazard'}),W:WO('sovereignSpan',{mode:'heal'})
});
// Entropy's unspecified drain resource is the actual enemy mana pool.
add('the-phylactery-artificer',9,{A:[R(40),{op:'manaDrain',target:'foe',dice:[1,4]}]});
add('the-grave-robber-gambler',7,{F:propSwing('shovel',{reach:1.35,critical:true,critDice:[1,8]})});
add('plague-bell-sexton',2,{A:WO('digEscape'),F:propSwing('shovel',{reach:1.35,effects:[D(2,6,'slashing'),{op:'decapitate'}]})});
add('the-grave-robber-gambler',7,{A:WO('graveFlip',{target:'foe'})});
add('toll-bridge-warden',7,{E:{op:'drawbridgeKick',target:'foe',mode:'wallStun'},A:{op:'drawbridgeKick',target:'foe',mode:'launch'},F:{op:'drawbridgeKick',target:'foe',mode:'impact'},W:{op:'drawbridgeKick',target:'foe',mode:'disengage'}});
add('clockwork-taxidermist',5,{
 E:{op:'brassRib',target:'self',item:'classBrassRib',mode:'armor'},A:{op:'brassRib',target:'self',item:'classBrassRib',mode:'pace'},
 F:{op:'brassRib',target:'self',item:'classBrassRib',mode:'spikes'},W:{op:'brassRib',target:'self',item:'classBrassRib',mode:'resist'}
});
add('toll-bridge-warden',3,{E:WO('pierPile',{mode:'cover'}),A:WO('pierPile',{mode:'vault'}),F:WO('pierPile',{mode:'spike'})});
add('clockwork-taxidermist',1,{
 E:{op:'mainspring',target:'self',mode:'prone'},A:{op:'mainspring',target:'self',mode:'dash'},
 F:{op:'mainspring',target:'self',mode:'trample'},W:{op:'mainspring',target:'self',mode:'wind'}
});
add('clockwork-taxidermist',7,{
 E:{op:'clawRack',target:'self',mode:'pin'},A:{op:'clawRack',target:'self',mode:'pounce'},F:{op:'clawRack',target:'self',mode:'bleed'}
});
add('the-grave-robber-gambler',9,{A:{op:'voluntaryProne',target:'self'},F:{op:'ankleStab',target:'foe',line:'melee',weapons:['dagger']}});
add('lantern-snuffer',4,{F:{op:'ambushEdge',target:'self',dice:[1,8],duration:18}});
add('lantern-snuffer',6,{E:B('attackDisadvantage',1,'foe'),A:{op:'shadowSide',target:'foe'},F:{op:'shadowStrike',target:'foe',line:'melee',dice:[1,8]}});
add('salt-marsh-ferryman',2,{
 E:B('mudPace',1),A:WO('marshPole',{mode:'vault'}),F:WO('marshPole',{mode:'sweep'}),W:WO('shallowWalk',{target:'self'})
});
add('clockwork-taxidermist',3,{
 E:{op:'jawLatch',target:'self',item:'classMechanicalJaw',mode:'grip'},
 A:{op:'jawLatch',target:'self',item:'classMechanicalJaw',mode:'reaction'},
 F:{op:'jawLatch',target:'self',item:'classMechanicalJaw',mode:'crush'},
 W:{op:'jawLatch',target:'self',item:'classMechanicalJaw',mode:'lock'}
});
add('toll-bridge-warden',2,{
 E:WO('verticalLeap',{family:'tariff',mode:'prone',target:'self'}),A:WO('verticalLeap',{family:'tariff',mode:'leap',target:'self'}),F:WO('verticalLeap',{family:'tariff',mode:'damage',target:'self'})
});
add('lantern-snuffer',8,{A:WO('verticalLeap',{family:'candle',mode:'leap',target:'self'}),F:WO('verticalLeap',{family:'candle',mode:'kick',target:'self'})});
add('clockwork-taxidermist',6,{
 E:{op:'windingKey',target:'self',item:'classWindingKey',mode:'stabilize'},
 A:{op:'windingKey',target:'self',item:'classWindingKey',mode:'wind'},
 F:{op:'windingKey',target:'self',item:'classWindingKey',mode:'overdrive'},
 W:{op:'windingKey',target:'self',item:'classWindingKey',mode:'repair',dice:[2,6]}
});
add('chimney-soot-augur',1,{F:{op:'smokeSneakEdge',target:'self',dice:[1,6],duration:18}});
add('chimney-soot-augur',4,{F:{op:'classProjectile',target:'foe',dice:[1,6],damageType:'fire',thermal:true}});
add('the-soul-lantern-shepherd',2,{E:{op:'wickHex',target:'foe',duration:6}});
add('stray-dog-vagabond',5,{A:{op:'voluntaryProne',target:'self'},E:{...B('armor',4),arm:true,condition:{who:'self',status:'prone'}}});
add('the-courier-post-rider',4,{
 E:WO('verticalLeap',{family:'grapple',mode:'landingWard',target:'self'}),
 A:WO('verticalLeap',{family:'grapple',mode:'leap',target:'self'}),
 F:WO('verticalLeap',{family:'grapple',mode:'sweep',target:'self'})
});
// Validate canonical stable lookup in caller; do not infer unsupported
// conditional/context-specific effects from similar names.
// Marsh staff vault moves a real held quarterstaff and uses genuine wet soil/water.
add('salt-marsh-ferryman',2,{E:B('mudPace',1),A:WO('marshPole',{mode:'vault'}),F:WO('marshPole',{mode:'sweep'}),W:WO('shallowWalk',{target:'self'})});
// Actual constructed lines support timed traversal and finite passengers.
add('rooftop-laundry-runner',1,{E:WO('lineZip',{mode:'steady',target:'self'}),A:WO('lineZip',{mode:'fast',target:'self'}),F:WO('lineZip',{mode:'kick',target:'self'}),W:WO('lineZip',{mode:'carry',target:'self'})});
export function extraSubclassEffect(ability,letter){
 if(typeof ability?.id!=='string'||!['E','A','F','W'].includes(letter))return null;
 return rows.get(ability.id)?.[letter]??null;
}
// Blood-vicar reactions use actual contact, never cast-time remote damage.
add('the-bile-vicar-blood-bellows',2,{A:{op:'clotShield',target:'self',duration:6}});
add('the-bile-vicar-blood-bellows',8,{A:[buffFeet(10),{op:'followupStrike',target:'self',line:'melee',hitOnly:true,duration:6}]});
add('the-glassblower',8,{A:{op:'caltropReaction',target:'self',duration:6}});
add('the-phylactery-artificer',5,Object.fromEntries(Object.entries({E:'anchor',A:'pull',F:'arc',W:'share'}).map(([l,mode])=>[l,{op:'soulTether',target:'self',mode,duration:6}])));
add('the-phylactery-artificer',3,Object.fromEntries(Object.entries({E:'armor',A:'knock',F:'shatter',W:'absorb'}).map(([l,mode])=>[l,{op:'bansheeAegis',target:'self',mode,duration:6}])));
add('the-phylactery-artificer',10,{E:{op:'lichDome',target:'self',duration:6}});
add('the-phylactery-artificer',8,Object.fromEntries(Object.entries({E:'survive',A:'teleport',F:'blast',W:'restore'}).map(([l,mode])=>[l,{op:'phylacteryBackup',target:'self',mode,duration:6}])));
add('the-taxidermist-scavenger-weaver',9,Object.fromEntries(Object.entries({E:'immune',A:'double',F:'energy',W:'siphon'}).map(([l,mode])=>[l,{op:'dualCore',target:'self',mode,duration:6}])));
add('the-taxidermist-scavenger-weaver',10,{E:{op:'apexChimera',target:'self',mode:'bind'},A:[R(30),{op:'apexChimera',target:'self',mode:'teleport'}],F:{op:'apexChimera',target:'self',mode:'breath'},W:{op:'apexChimera',target:'self',mode:'split'}});
add('the-ossuary-palanquin-bearer',2,Object.fromEntries(Object.entries({E:'pin',A:'range',F:'splinter',W:'reload'}).map(([l,mode])=>[l,{op:'femurBallista',target:'self',mode,duration:6}])));
add('the-ossuary-palanquin-bearer',8,Object.fromEntries(Object.entries({E:'plate',A:'extra',F:'cleave',W:'rescue'}).map(([l,mode])=>[l,{op:'graftHarness',target:'self',mode,duration:6}])));
add('the-phylactery-artificer',10,{F:[R(40),{op:'lichBeam',target:'self'}]});
add('the-taxidermist-scavenger-weaver',8,{W:{op:'throwItem',target:'foe',source:'raw',item:'classEmbalmingFlask',contactOnly:true,rupture:{restore:true}}});
add('the-taxidermist-scavenger-weaver',3,{W:propThrow('classSinewTether',{contactOnly:true,impact:[{op:'sinewPull',target:'foe',contact:true}]})});
add('the-choir-master-of-the-damned',2,{A:[R(20,false,true),{op:'dirgeFlee',target:'foes'}]});
add('the-choir-master-of-the-damned',7,{F:{op:'aura',target:'self',side:'foes',radius:3,duration:19,interval:6,firstDelay:6,stacking:true,effects:[D(1,4,['psychic','necrotic'])]}});
add('the-phylactery-artificer',10,{A:{op:'lichBonus',target:'self',duration:6}});
add('the-shadow-puppeteer',6,{
 E:WO('verticalLeap',{family:'guillotine',mode:'prone',target:'self'}),
 A:[R(25),WO('verticalLeap',{family:'guillotine',mode:'leap',target:'self'})],
 F:WO('verticalLeap',{family:'guillotine',mode:'damage',target:'self'}),
 W:WO('verticalLeap',{family:'guillotine',mode:'silent',target:'self'})
});
add('the-shadow-puppeteer',8,{
 // Actual targeted Dex save on a real elemental area pulse; fall protection
 // applies to a measured 40-foot-or-less native fall, not ordinary damage.
 E:WO('verticalLeap',{family:'spool',mode:'evasion',target:'self'}),
 A:[R(30),WO('verticalLeap',{family:'spool',mode:'leap',target:'self'})],
 F:WO('verticalLeap',{family:'spool',mode:'kick',target:'self'}),
 W:WO('verticalLeap',{family:'spool',mode:'cushion',target:'self'})
});
add('the-shadow-puppeteer',3,{A:WO('trapPlace',{subtype:'wire',anchored:true,radius:3})});
add('clockwork-taxidermist',2,{F:{op:'clockworkAugment',target:'self',mode:'laser'}});
add('clockwork-taxidermist',7,{W:{op:'clockworkAugment',target:'self',mode:'climb'}});
add('clockwork-taxidermist',8,{A:{op:'clockworkAugment',target:'self',mode:'pivot'},F:{op:'clockworkAugment',target:'self',mode:'tail'},W:{op:'clockworkAugment',target:'self',mode:'guard'}});
add('clockwork-taxidermist',9,{F:{op:'clockworkAugment',target:'self',mode:'counter'},W:{op:'escapementEscape',target:'self'}});
add('clockwork-taxidermist',10,{E:{op:'overwindCore',target:'self',mode:'stun'},A:{op:'overwindCore',target:'self',mode:'leap'},F:{op:'overwindCore',target:'self',mode:'damage'},W:{op:'overwindCore',target:'self',mode:'safe'}});
add('the-soul-lantern-shepherd',1,{E:[R(30),{op:'specterBeacon',target:'self'}]});
add('the-soul-lantern-shepherd',3,{F:WO('trapPlace',{subtype:'freeze',chillDice:[1,8]})});
add('the-soul-lantern-shepherd',5,{W:{op:'weakSaves',target:'self'}});
add('the-soul-lantern-shepherd',9,{F:{op:'mediumPossess',target:'foe'}});
add('the-soul-lantern-shepherd',10,{F:{op:'spiritSwarm',target:'self'}});
add('the-choir-master-of-the-damned',8,{F:{op:'choirAvenge',target:'self'}});
add('the-choir-master-of-the-damned',8,{A:{op:'choirTelepathy',target:'self'}});
add('the-soul-lantern-shepherd',10,{A:{op:'wickTeleport',target:'self'}});
add('the-choir-master-of-the-damned',10,{A:{op:'requiemMove',target:'self'}});
add('the-shadow-puppeteer',10,{A:[R(30),{op:'grandPuppet',target:'self'}],F:[R(30),{op:'grandShred',target:'self'}]});
add('the-grave-robber-gambler',3,{A:{op:'diceSwap',target:'self'}});
add('the-grave-robber-gambler',4,{A:{op:'borrowedTime',target:'self',mode:'move'},F:{op:'borrowedTime',target:'self',mode:'strike'}});
add('the-grave-robber-gambler',6,{E:{op:'roulette',target:'self',mode:'hex'},A:{op:'roulette',target:'self',mode:'bounce'},F:{op:'roulette',target:'self',mode:'burst'},W:{op:'roulette',target:'self',mode:'transfer'}});
add('the-grave-robber-gambler',8,{A:{op:'snakeReaction',target:'self'}});
add('the-grave-robber-gambler',10,{A:{op:'jackpotHorde',target:'self'}});
add('the-grave-robber-gambler',5,{W:shotLease('coverRicochet')});
add('stray-dog-vagabond',2,{F:shotLease('impactDamage',{impactDice:[1,6],damageType:'piercing'}),W:shotLease('coverRicochet')});
add('stray-dog-vagabond',4,{A:{op:'houndRide',target:'self'},F:{op:'houndTactics',target:'self'}});
add('stray-dog-vagabond',7,{E:{op:'fleaBite',target:'self',mode:'hex'},A:{op:'fleaBite',target:'self',mode:'scurry'},F:{op:'fleaBite',target:'self',mode:'poison'}});
add('stray-dog-vagabond',10,{A:{op:'houndDrag',target:'self'}});
add('stray-dog-vagabond',9,{W:WO('verticalLeap',{family:'fence',mode:'hide',target:'self'})});
// An actual carried basket can be braced as cover or used for one landing catch.
add('rooftop-laundry-runner',7,{E:{op:'basketStance',mode:'cover',target:'self',source:'raw',item:'furn_basket'},W:{op:'basketStance',mode:'catch',target:'self',source:'raw',item:'furn_basket'}});
export function extraSubclassEffectEntries(){return [...rows].map(([id,letters])=>({id,letters}));}

// Ferryman: the named crafted oar, ordinary physical fit/collision and true splash contact.
add('salt-marsh-ferryman',5,{E:{op:'oarGuard',target:'self',mode:'parry'},A:{op:'oarGuard',target:'self',mode:'push'},F:propSwing('classOar',{reach:1.45,effects:[D(1,6,'bludgeon')]}),W:{op:'oarGuard',target:'self',mode:'splash'}});

add('lantern-snuffer',4,{A:{op:'quickHide',target:'self'}});

add('stray-dog-vagabond',5,{W:{op:'areaAvoid',target:'self',mode:'muddy'}});

// Physical respiration lasts through a dive, not only one combat pulse.
add('chimney-soot-augur',1,{W:B('smokeBreathing',1,'self',60)});
add('salt-marsh-ferryman',3,{E:B('suffocationResist',.5,'self',60),F:{op:'scaldMist',target:'self'},W:B('breathCapacity',3,'self',60)});

add('chimney-soot-augur',6,{A:{...B('invisible',1),arm:true,condition:{inSmoke:true,moving:true}},W:B('inhaledPoisonImmune',1,'self',60)});

// Owned installed graft organs. No free graft or unpurchased elemental perk.
add('the-taxidermist-scavenger-weaver',6,Object.fromEntries(Object.entries({E:'recoil',A:'speed',F:'edge',W:'explode'}).map(([letter,mode])=>[letter,{op:'graftOrgan',target:'self',organ:'core',mode}])));
add('the-taxidermist-scavenger-weaver',7,Object.fromEntries(Object.entries({E:'disadvantage',A:'spit',F:'ongoing',W:'salve'}).map(([letter,mode])=>[letter,{op:'graftOrgan',target:'self',organ:'venom',mode}])));

add('chimney-soot-augur',2,{F:WO('structureDamage',{weakOnly:true,distance:1.2,radius:.9,dice:[2,6]}),W:{op:'draftSense',target:'self',mode:'hazards'}});
add('bell-wire-surveyor',8,{A:{op:'draftSense',target:'self',mode:'weakStructure'}});
add('chimney-soot-augur',4,{E:{op:'draftSense',target:'self',mode:'thinWall'},W:{op:'draftSense',target:'self',mode:'affliction'}});
add('reliquary-appraiser',6,{E:{op:'draftSense',target:'self',mode:'thinBarrier'},A:{op:'draftSense',target:'self',mode:'hiddenLocks'},W:WO('trapBypass',{radius:1.7})});
add('reliquary-appraiser',3,{E:B('glyphSave',3),A:WO('trapWardPass',{target:'self',radius:3}),F:{op:'runeDraw',target:'foe',mode:'overload'},W:{op:'runeDraw',target:'foe',mode:'siphon'}});
add('reliquary-appraiser',4,{W:{op:'draftSense',target:'foe',mode:'intent'}});
add('the-soul-lantern-shepherd',4,{W:{op:'draftSense',target:'self',mode:'stoneWall'}});

// Each selected Rapid Stitch variant reconciles one physical satchel recipe.
add('the-taxidermist-scavenger-weaver',2,{E:WO('graftBind',{parts:2,rapid:'shield',dice:[1,6]}),A:[{op:'tempo',factor:.5},WO('graftBind',{parts:2,rapid:'fast'})],F:WO('graftBind',{parts:2,rapid:'immediate'})});

add('iron-lung-diver',4,{W:{op:'tankReserve',target:'self'}});
// Eave Drop applies only to actual falling/occupied elevated rope travel.
add('rooftop-laundry-runner',3,{E:WO('eaveDrop',{mode:'protect',target:'self'}),A:WO('eaveDrop',{mode:'bounce',target:'self'}),F:WO('eaveDrop',{mode:'strike',target:'self'}),W:WO('eaveDrop',{mode:'silent',target:'self'})});

add('cart-wright-ravager',7,{F:propSwing('classHarnessWhip',{reach:1.2,effects:[D(1,4,'slashing')]})});

add('iron-lung-diver',1,{W:B('sealedBreathing',1,'self',60)});
add('iron-lung-diver',4,{F:{op:'tankPressure',target:'self'}});
// Awn-Bounce actual double impulse, midair armor/contact and clearance.
add('rooftop-laundry-runner',5,{E:WO('verticalLeap',{family:'awn',mode:'armor',target:'self'}),A:WO('verticalLeap',{family:'awn',mode:'doubleJump',target:'self'}),F:WO('verticalLeap',{family:'awn',mode:'slash',target:'self'}),W:WO('verticalLeap',{family:'awn',mode:'hazards',target:'self'})});

add('the-taxidermist-scavenger-weaver',5,Object.fromEntries(Object.entries({E:'evasion',A:'flight',F:'dive',W:'carry'}).map(([letter,mode])=>[letter,{op:'wingedGraft',target:'self',mode}])));

add('chimney-soot-augur',6,{F:B('breathWeaponResist',.5)});
// Grapple-Pole W permits only a named nearby consenting party member and
// the actual held pole, with a physically revalidated short hook rescue.
add('the-courier-post-rider',4,{W:WO('verticalLeap',{family:'grapple',mode:'hook',target:'self'})});

add('the-choir-master-of-the-damned',3,Object.fromEntries(Object.entries({E:'armor',A:'pace',F:'weapon',W:'undead'}).map(([letter,mode])=>[letter,{op:'choirBorrow',target:'self',mode}])));
add('the-choir-master-of-the-damned',4,{E:{op:'choirBorrow',target:'self',mode:'grip'},A:{op:'choirBorrow',target:'self',mode:'swap'},W:{op:'choirBorrow',target:'self',mode:'disengage'}});
add('the-choir-master-of-the-damned',6,{E:{op:'choirEncore',target:'self',mode:'survive'},F:{op:'choirEncore',target:'self',mode:'repeat'}});
add('stray-dog-vagabond',9,{E:WO('verticalLeap',{family:'fence',mode:'wall',target:'self'}),F:WO('verticalLeap',{family:'fence',mode:'kick',target:'self'})});
add('chimney-soot-augur',5,{E:WO('updraft',{mode:'cling',target:'self'}),A:WO('updraft',{mode:'climb',target:'self'})});

add('lantern-snuffer',9,{W:{op:'oilBlade',target:'self',line:'melee',weapons:['sword','dagger','rapier','greatsword','axe']}});
add('chimney-soot-augur',5,{F:WO('updraft',{mode:'plunge',target:'self'}),W:WO('updraft',{mode:'shaft',target:'self'})});

add('the-choir-master-of-the-damned',5,Object.fromEntries(Object.entries({E:'taunt',A:'relay',F:'backlash',W:'redirect'}).map(([letter,mode])=>[letter,{op:'ventriloquist',target:'self',mode}])));
add('the-soul-lantern-shepherd',2,Object.fromEntries(Object.entries({A:'behind',F:'flank',W:'intercept'}).map(([letter,mode])=>[letter,{op:'poltergeist',target:'self',mode}])));
// Gutter Run is timed physical movement rather than a generic displacement.
add('rooftop-laundry-runner',8,{E:WO('gutterRun',{mode:'wall',target:'self'}),A:WO('gutterRun',{mode:'dash',target:'self'}),F:WO('gutterRun',{mode:'strike',target:'self'}),W:WO('gutterRun',{mode:'grip',target:'self'})});

add('stray-dog-vagabond',1,{E:{op:'houndPack',target:'self',mode:'block'},A:[R(30),{op:'houndPack',target:'self',mode:'summon'}],F:{op:'houndPack',target:'self',mode:'bite'},W:{op:'houndPack',target:'self',mode:'fetch'}});
add('stray-dog-vagabond',4,{W:{op:'houndCamp',target:'self'}});
add('stray-dog-vagabond',6,{F:propThrow('classBoneToss',{contactOnly:true,impact:[{op:'houndPile',target:'foe',contact:true}]})});

add('stray-dog-vagabond',10,{F:{op:'houndMiracle',target:'self'}});
add('the-ossuary-palanquin-bearer',5,{E:WO('catapultToss',{mode:'stun',target:'self'}),A:WO('catapultToss',{mode:'range',target:'self'}),F:WO('catapultToss',{mode:'meteor',target:'self'}),W:WO('catapultToss',{mode:'cushion',target:'self'})});
add('cart-wright-ravager',2,{E:WO('axleVault',{mode:'ward',target:'self'}),A:WO('axleVault',{mode:'long',target:'self'}),F:WO('axleVault',{mode:'kick',target:'self'}),W:WO('axleVault',{mode:'reset',target:'self'})});

add('the-glassblower',5,{W:{op:'mirrorImage',target:'self'}});

add('the-glassblower',5,{A:[R(15),{op:'quartzBeam',target:'self',mode:'bounce'}],F:[R(15),{op:'quartzBeam',target:'self',mode:'laser'}]});
// Sub-Bass clears only genuinely deposited traversable rubble in the
// directed shockwave, restoring the exact underlying terrain grade.
add('bellfounder',5,{W:WO('terrainClear',{target:'self',radius:3,cone:true})});

add('the-glassblower',2,{E:{op:'glassAegis',target:'self',mode:'armor'},A:[{op:'tempo',factor:.5},{op:'glassAegis',target:'self',mode:'fast'}],F:{op:'glassAegis',target:'self',mode:'shatter'},W:{op:'glassAegis',target:'self',mode:'absorb'}});
add('iron-lung-diver',10,{A:WO('surfaceSurge',{target:'self'})});
add('salt-marsh-ferryman',8,{A:WO('lanternBeacon',{target:'self'})});

add('cartographer-of-ruin',2,{E:WO('slopeKnock',{target:'foe'}),F:WO('slopeHigh',{target:'foe'}),W:WO('slopeSlide',{target:'self'})});
add('the-cartographer',6,{A:WO('contourVault',{target:'self'}),F:WO('contourPlunge',{target:'self'}),W:WO('slopeSmooth',{radius:.92})});

// Furnace Charge: one actual ground path combines independently learned effects.
add('kiln-breaker',8,{E:{op:'furnaceCharge',target:'self',mode:'breach'},A:{op:'furnaceCharge',target:'self',mode:'speed'},F:{op:'furnaceCharge',target:'self',mode:'trail'},W:{op:'furnaceCharge',target:'self',mode:'shield'}});

add('the-cartographer',1,{E:WO('foldSpace',{mode:'lock'}),A:WO('foldSpace',{mode:'pull'}),F:WO('foldSpace',{mode:'crush'}),W:WO('foldSpace',{mode:'clear'})});

// Recover one actual learned, spent cooldown slot (never replenish the casting slot itself).
add('reliquary-appraiser',10,{W:{op:'refreshSlots',kind:'spell',target:'self'}});

add('the-cartographer',9,{E:WO('eraseLine',{mode:'wall'}),A:WO('eraseLine',{mode:'path'}),F:WO('eraseLine',{mode:'static',target:'foe'}),W:WO('eraseLine',{mode:'field'})});

add('plague-bell-sexton',9,{W:{op:'neutralizeCurse',target:'allies',partyOnly:true,curseOnly:true,touch:true,radius:.9}});
add('plague-bell-sexton',7,{E:B('ignoreLoadSlow',1)});
add('the-debt-collector',6,{A:B('ignoreHeavyArmorPace',1),F:{op:'escrowHeat',target:'self'}});

add('the-cartographer',5,{E:WO('scaleDistortion',{mode:'shrink'}),A:WO('scaleDistortion',{mode:'move'}),F:WO('scaleDistortion',{mode:'projectile'}),W:WO('scaleDistortion',{mode:'heal'})});

// Short, actual consented party links; harmful shares and HP exchanges cannot be forced.
const bond=mode=>({op:'partyBond',target:'self',mode});
add('funeral-mourner',3,{E:bond('damage'),A:[R(30),bond('link')],F:bond('echo'),W:bond('save')});
add('coin-flip-arbiter',9,{E:bond('dr'),A:bond('swap'),W:bond('heal')});
add('town-crier-herald',6,{W:bond('heal')});
// Event-specific class reactions occur only at the genuine combat receipt.
add('town-crier-herald',6,{F:B('opposedAttackBonus',2)});
add('town-crier-herald',8,{E:S('slow','foe',.5),A:B('suppressBonusAction',1,'foe')});
add('funeral-mourner',6,{E:B('suppressReactions',1,'foe'),A:{op:'classEventTrigger',target:'self',trigger:'guiltHurt'},W:{op:'guiltRedirect',target:'self'}});
add('debt-collector-cantor',5,{A:{op:'classEventTrigger',target:'foe',trigger:'defaultMiss'}});
add('cipher-weaver',2,{E:B('magicResistBypass',1),A:{op:'elementSwap',target:'self'},F:{op:'volatileShift',target:'self'},W:{op:'adaptResistance',target:'self'}});

add('cipher-weaver',8,{A:{op:'subtleCast',target:'self'},F:{op:'sneakSpell',target:'self'}});
add('cipher-weaver',1,{A:{op:'padBonus',target:'self'},F:{op:'padFeedback',target:'self'}});
add('cipher-weaver',5,{A:{op:'scrambleAura',target:'self'}});
add('cipher-weaver',4,{E:{op:'wildStable',target:'self'},A:coinRx('checksumReroll',false)});
add('cipher-weaver',10,{A:initiative(0,'self',{priority:true})});
add('cipher-weaver',6,{E:{op:'keySave',target:'self'},F:{op:'keyEdge',target:'self'}});
add('cipher-weaver',6,{W:bond('buff')});

add('the-debt-collector',5,{E:propSwing('classSealGavel',{reach:1.15,effects:[S('deaf'),S('stagger')]}),F:propSwing('classSealGavel',{reach:1.15,effects:[D(2,6,['thunder','bludgeon'])]})});

add('coin-flip-arbiter',6,{W:{op:'buffTransfer',target:'foe',mode:'copy'}});
add('the-soul-lantern-shepherd',9,{W:{op:'buffTransfer',target:'foe',mode:'siphon'}});

add('reliquary-appraiser',1,{E:{op:'draftSense',target:'self',mode:'detectCurse'},A:{op:'draftSense',target:'self',mode:'inspectGear'}});

add('chimney-soot-augur',10,{E:WO('chimneyCollapse',{mode:'bury'}),A:[R(60),WO('chimneyCollapse',{mode:'remote'})],F:WO('chimneyCollapse',{mode:'damage'}),W:WO('chimneyCollapse',{mode:'safe'})});
add('cartographer-of-ruin',10,{E:WO('collapsePlan',{mode:'bury'}),A:WO('collapsePlan',{mode:'signal'}),F:WO('collapsePlan',{mode:'damage'}),W:WO('collapsePlan',{mode:'shield'})});

add('bell-wire-surveyor',2,{A:{op:'trapPace',target:'self',duration:6}});

add('reliquary-appraiser',8,{A:{op:'counterfeitSwap',target:'self'}});
add('rooftop-laundry-runner',6,{W:{op:'soapyCleanse',target:'self'}});

add('the-cartographer',10,{E:WO('redrawReality',{mode:'stun'}),A:WO('redrawReality',{mode:'swap'}),F:WO('redrawReality',{mode:'rupture'}),W:WO('redrawReality',{mode:'reset'})});

const oath=mode=>({op:'classOath',target:'self',mode});
add('debt-collector-cantor',9,{E:oath('truth'),A:{op:'draftSense',target:'foe',mode:'socialIntent'},F:oath('burn'),W:oath('pact')});
add('chimney-soot-augur',9,{E:oath('insight'),A:oath('ambush'),F:oath('intimidate')});

add('the-choir-master-of-the-damned',9,{E:{op:'gildedCharm',target:'foe'},F:oath('bonusIntimidate')});

add('the-choir-master-of-the-damned',9,{A:{op:'gildedCheck',target:'foe'}});

// Real-time physical curse, corpse pyre, and grief-field upgrades.
add('plague-bell-sexton',5,{E:{op:'rotCurse',target:'foe',mode:'weaken'},A:{op:'rotCurse',target:'foe',mode:'jump'}});
add('the-debt-collector',7,{F:[B('strengthPenalty',2,'foe'),B('opposedAttackBonus',-2,'foe')]});
add('plague-bell-sexton',10,{A:Y('kill',[{op:'moveAway',target:'self',distance:2}]),F:{op:'corpsePyre',target:'self',dice:[2,6]}});
add('funeral-mourner',2,{E:[veil('spiritFog',{radius:1.5,cover:true}),{...B('armor',2),condition:{inSpiritFog:true},arm:true}],F:aura('foes',[D(1,4,'cold','foe')],{radius:1,interval:2,duration:6})});
add('funeral-mourner',4,{F:WO('ectoTrail',{target:'self',mode:'necrotic',duration:6})});
add('funeral-mourner',8,{W:{op:'fearHarvest',target:'self',radius:3}});
add('funeral-mourner',10,{E:{...S('stun','foes'),radius:2.5},A:[{...R(30),base:D(1,4,'necrotic','foes',{radius:2.5})},{op:'areaModifier',targetOp:'damage',bonusRadius:3.5},{op:'areaModifier',targetOp:'status',bonusRadius:3.5}]});

add('the-cartographer',8,{E:WO('marginNote',{mode:'hold'}),A:WO('marginNote',{mode:'react'}),F:WO('marginNote',{mode:'burn'}),W:WO('marginNote',{mode:'store'})});

add('coin-flip-arbiter',8,{W:{op:'coinRestore',target:'self'}});
add('coin-flip-arbiter',9,{F:{op:'splitPotDamage',target:'self'}});
add('coin-flip-arbiter',10,{A:{op:'extraPrimaryTurn',target:'self'},F:D(3,6,'psychic','foes',{radius:3})});
add('town-crier-herald',10,{A:[{op:'extraPrimaryTurn',target:'self'},V('move',10)]});

add('plague-bell-sexton',4,{F:{op:'lastRitesBanish',target:'foe'}});
add('plague-bell-sexton',7,{F:B('steadySwing',1),W:{op:'armoredRest',target:'self'}});
add('plague-bell-sexton',9,{A:B('ignoreAshSlow',1)});

add('bell-wire-surveyor',8,{E:WO('faultRoof',{mode:'collapse'}),W:WO('faultRoof',{mode:'shore'})});

add('cart-wright-ravager',7,{E:bond('anchorPull'),A:bond('towFull'),W:bond('towHeal')});

add('cartographer-of-ruin',3,{F:WO('terrainPit',{radius:.65,amount:.25,sharp:true})});

add('cartographer-of-ruin',7,{A:WO('windTail',{target:'self'}),F:WO('windFlame',{target:'self'})});

add('bell-wire-surveyor',10,{E:WO('deadZone',{mode:'mute',target:'self'}),A:WO('deadZone',{mode:'bubble',target:'self'}),F:WO('deadZone',{mode:'implode',target:'self'}),W:WO('deadZone',{mode:'cleanse',target:'self'})});

add('chimney-soot-augur',4,{A:WO('emberWarn',{target:'self'})});

add('chimney-soot-augur',8,{F:WO('backdraftIgnite')});
add('chimney-soot-augur',8,{W:shotLease('coverRicochet')});

add('chimney-soot-augur',2,{E:{op:'draftSense',target:'self',mode:'secretDoor'}});

add('chimney-soot-augur',7,{E:WO('crevicePeek',{mode:'cover',target:'self'}),A:WO('crevicePeek',{mode:'aim',target:'self'}),F:WO('crevicePeek',{mode:'precision',target:'self'})});

add('cartographer-of-ruin',5,{W:WO('coordMark',{mode:'weak',target:'foe'})});
add('cartographer-of-ruin',1,{F:WO('coordMark',{mode:'grid',target:'foe'})});

add('cartographer-of-ruin',1,{A:WO('gridFlank',{target:'foe'})});
