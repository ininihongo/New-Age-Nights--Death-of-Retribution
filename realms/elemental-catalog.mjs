
/**
 * Elemental magic definitions. Seconds are real, funded casting seconds. Spatial
 * dimensions are world tiles. Explicit secondary phases are intentional; a
 * single damage event always uses one normalized composite profile.
 */
export const ELEMENTAL_LETTERS = Object.freeze(["E", "A", "F", "W"]);
export const ELEMENTAL_CANTRIPS = Object.freeze({
  E: Object.freeze({name:"Earth", domain:"Space", color:"#ae8c65"}),
  A: Object.freeze({name:"Air", domain:"Time", color:"#c7eaff"}),
  F: Object.freeze({name:"Fire", domain:"Death", color:"#ff8051"}),
  W: Object.freeze({name:"Water", domain:"Life", color:"#50bad9"}),
});
export const LIGHT_THRESHOLDS = Object.freeze([0,2,5,10,20]);
export const SINGLE_THRESHOLDS = LIGHT_THRESHOLDS;
export const COMPOSITE_THRESHOLDS = Object.freeze([3,6,9,12,20]);
export const ELEMENTAL_FOCUSES = Object.freeze({
  bare: Object.freeze({capacity:1, maxSeconds:Infinity}),
  wand: Object.freeze({capacity:2, maxSeconds:3, maxSingleTier:1, cooldown:2.1}),
  staff: Object.freeze({capacity:2, maxSeconds:6}),
  grimoire: Object.freeze({capacity:3, maxSeconds:99}),
});
export const ELEMENTAL_GLOW = Object.freeze([
  Object.freeze({name:"Glimmer",radius:1.5,intensity:.22}),
  Object.freeze({name:"Light Orb",radius:2.9,intensity:.41}),
  Object.freeze({name:"Lantern",radius:4.8,intensity:.59}),
  Object.freeze({name:"Beacon",radius:7.1,intensity:.78}),
  Object.freeze({name:"Radiant Focus",radius:10,intensity:.94}),
]);

const p=(mode,damage,options={})=>({mode,damage,...options});
const bolt=(damage,options={})=>p("projectile",damage,{range:10,radius:.24,speed:12,...options});
const cone=(damage,options={})=>p("cone",damage,{range:4,angle:Math.PI/3,...options});
const area=(damage,options={})=>p("area",damage,{radius:2,...options});
const line=(damage,options={})=>p("line",damage,{range:7,width:.65,...options});
const wave=(damage,options={})=>p("wave",damage,{range:8,width:2.4,speed:5,...options});
const field=(damage,options={})=>p("field",damage,{radius:2.5,duration:3.2,interval:.8,...options});
const chain=(damage,options={})=>p("chain",damage,{range:3.4,count:3,falloff:.65,...options});
const scatter=(damage,options={})=>p("scatter",damage,{range:6,radius:.19,speed:9,count:4,spread:1.1,...options});
const hit=(phase)=>({...phase,trigger:"impact"});
const end=(phase)=>({...phase,trigger:"end"});
const along=(phase)=>({...phase,trigger:"along"});
const S=(id,duration,magnitude=1)=>({id,duration,magnitude});
const burn=(duration=2.4,magnitude=1.15)=>S("burn",duration,magnitude);
const slow=(duration=2.1,magnitude=.3)=>S("slow",duration,magnitude);
const root=(duration=1.45)=>S("root",duration);
const stagger=(duration=.75)=>S("stagger",duration);
const aim=(duration=2,magnitude=.28)=>S("aim",duration,magnitude);
const wet=(duration=3)=>S("wet",duration);
const seal=(duration=3.2,magnitude=1)=>S("healBlock",duration,magnitude);
const haste=(duration=2.6,magnitude=.2)=>S("haste",duration,magnitude);
const spark=S("ignite",1.2);
const quench=S("extinguish",.6);
const topo=(kind,radius,options={})=>({kind,radius,...options});
const spell=(name,summary,...phases)=>({name,effect:{summary,phases}});
const center=(options={})=>({anchor:"caster",...options});

export const SINGLE_CANTRIP_CATALOGUE = {
  E:[
    spell("Dust Flick","Disrupt aim with a close grit puff.",cone(2,{range:2,angle:1.25,status:[aim()]})),
    spell("Pebble Shot","Throw a small, fast stone.",bolt(7,{range:11,speed:20})),
    spell("Stone Lance","Drive a thin stone lance through its targets.",bolt(12,{pierce:3,range:13,radius:.18,speed:18})),
    spell("Boulder Rush","A rolling boulder shoves foes along its path.",wave(17,{width:1.4,range:10,speed:5.8,push:1.3,terrain:topo("ripple",1.2,{height:.16,duration:.8})})),
    spell("Stonewave","A rolling earth crest slams, shoves and staggers foes in its path.",wave(36,{range:14,width:2.30,speed:5.7,push:1.30,earthCrest:true,status:[stagger(1.30)],terrain:topo("ripple",1.6,{height:.43,duration:.95})})),
  ],
  A:[
    spell("Air Puff","Push gently and disturb loose objects.",cone(1,{range:3.2,angle:1.35,push:.68,loose:true,wind:true})),
    spell("Air Bullet","Launch a narrow pressure shot.",bolt(7,{speed:24,radius:.17,range:14,push:.52,wind:true})),
    spell("Gust Blast","Drive a forceful cone of wind.",cone(12,{range:7,angle:1.25,push:1.65,loose:true,wind:true})),
    spell("Gale Front","An advancing wall of wind drives back foes and turns incoming shots.",wave(16,{range:17,width:3.55,speed:8,push:2.20,status:[stagger(.50)],loose:true,wind:true})),
    spell("Chronal Squall","Leave a brief time-slowing zone behind a wind burst.",wave(18,{range:15,width:3.85,speed:7,push:1.7,loose:true,wind:true}),end(field(0,{radius:3.4,duration:5,interval:1,status:[slow(1.35,.5)]}))),
  ],
  F:[
    spell("Spark","Scorch on contact and ignite suitable tinder.",cone(3,{range:1.55,angle:.64,status:[spark]})),
    spell("Ember Bolt","A fast ember sets the target briefly alight.",bolt(7,{speed:16,status:[burn(2,1.25),spark]})),
    spell("Flame Blast","Release a wide cone of fire.",cone(13,{range:3.75,angle:1.55,status:[burn(2,1.5),spark]})),
    spell("Flame Torrent","Release a flame stream that lasts after casting.",cone(6,{range:5.5,angle:.63,duration:2.2,pulses:5,interval:.5,status:[burn(1.6,1.5),spark]})),
    spell("Ashen Pyre","A burning impact creates an area that suppresses healing.",bolt(11,{range:13}),end(field(6,{radius:3.35,duration:4.8,interval:.8,status:[burn(),seal(1.5),spark],terrain:topo("scorch",3.4,{duration:9})}))),
  ],
  W:[
    spell("Water Mist","Wet targets and douse small flames.",cone(0,{range:2.6,angle:1.5,status:[wet(),quench],applyAllies:true})),
    spell("Water Ball","Strike with a blunt water projectile.",bolt(8,{range:10,speed:12,radius:.33,push:.35,status:[wet()]})),
    spell("Water Blast","Push back targets with a wide burst of water.",cone(12,{range:4.8,angle:1.28,push:1.3,status:[wet()]})),
    spell("Water Torrent","A released stream steadily pushes enemies.",cone(5,{range:5.9,angle:.57,duration:2.5,pulses:5,interval:.55,push:.6,status:[wet()]})),
    spell("Vital Tide","A traveling wave pushes enemies and restores allies.",wave(18,{range:12,width:4.1,speed:7,push:1.25,heal:8,healBudget:22,status:[wet()]})),
  ],
};

const CATACLYSM_IMPACT = area(31,{radius:4.65,push:1.25,status:[burn(4.1,2.0),stagger(1.25)],terrain:topo("crater",4.65,{depth:1.65,height:.63,asymmetric:true,expose:true,duration:0})});
export const TWO_CANTRIP_CATALOGUE = {
  EE:[
    spell("Stone Dart","A concentrated piercing shot.",bolt(12,{range:11,radius:.18,pierce:2,speed:16})),
    spell("Shale Volley","Cast a spread of stone fragments.",scatter(8,{count:5,spread:.9,pierce:1,range:8,speed:14})),
    spell("Gravity Lance","The impact pins its target briefly.",bolt(22,{range:14,speed:13,status:[root(2.35)]})),
    spell("Fault Wave","A rupture staggers successive targets.",wave(26,{range:12,width:2.2,speed:5.5,push:.65,status:[stagger(1.15)],terrain:topo("ripple",1.25,{height:.46,duration:.85})})),
    spell("Seismic Crown","Stone erupts outward and forms temporary cover.",area(24,center({radius:2.1,push:.65,status:[stagger()]})),area(19,center({radius:4.3,innerRadius:2,delay:.45,push:1.1,terrain:topo("cover",4.3,{duration:10,height:.8,ring:true})}))),
  ],
  EA:[
    spell("Sand Dart","An abrasive shot briefly disrupts aim.",bolt(11,{speed:16,range:11,status:[aim(2.4,.37)]})),
    spell("Dust Cyclone","A moving vortex carries damaging grit.",wave(15,{range:10,width:2.2,speed:4.5,push:-.65,status:[aim(2.2,.32)]}),along(area(3,{radius:1.15,interval:.55,status:[aim(1.2)]}))),
    spell("Orbiting Shards","Rubble circles the impact point and strikes inward.",bolt(10,{range:12}),end(scatter(11,{count:5,orbit:2.65,delay:.9,spread:6.28,inward:true,range:3.5,push:-.6}))),
    spell("Gravity Tempest","Suspended debris drops across the area.",area(5,{radius:3.6,push:-.85,status:[slow(.95,.6)]}),area(29,{radius:3.6,delay:.9,status:[stagger(1.2)]})),
    spell("Dune Maelstrom","A vortex gathers targets, then collapses into a ridge.",field(5,{radius:3.6,duration:2.7,interval:.65,push:-.75,status:[aim(1.1,.35)]}),area(21,{radius:2.8,delay:2.85,push:.86,terrain:topo("ridge",2.8,{duration:11,height:.55})})),
  ],
  EF:[
    spell("Fireball","A burning projectile explodes on impact.",bolt(7,{range:13,radius:.32,speed:14,status:[burn(2,1.2)]}),end(area(15,{radius:2.1,status:[burn(2.6,1.4),spark]}))),
    spell("Meteor","A large penetrating meteor explodes at terrain, range or fuse.",bolt(14,{range:18,radius:.67,speed:10,pierce:7,duration:1.8}),end(area(20,{radius:3.0,push:.85,status:[burn(2.85,1.5),stagger()]}))),
    spell("Bolide","A penetrating meteor creates a terrain shockwave as it explodes.",bolt(16,{range:20,radius:.77,speed:11,pierce:8,duration:1.82}),end(area(22,{radius:3.35,push:.9,status:[burn(3,1.7)]})),end(wave(17,{range:8.8,width:3.5,speed:5,push:1.2,status:[stagger(1.05)],terrain:topo("ripple",1.94,{height:.6,duration:.92})}))),
    spell("Asteroid","A steep impact slams into the ground and blasts nearby enemies.",bolt(0,{range:21,radius:.83,speed:13,trajectory:"steep",height:8}),end(area(32,{radius:4.1,push:1.3,status:[burn(3.2,1.8),stagger(1.15)],terrain:topo("crater",4.1,{depth:1.35,height:.52,asymmetric:true,expose:true,duration:0})})),end(area(0,{radius:4.1,terrain:topo("scorch",4.1,{duration:28})}))),
    spell("Cataclysm Asteroid","An asymmetric crater opens fissures and leaves lingering scorched ground.",bolt(0,{range:24,radius:1.05,speed:13,trajectory:"shallow",height:6.5}),end(CATACLYSM_IMPACT),end(line(15,{range:8.7,width:1.2,delay:1.35,pulses:3,interval:1.05,status:[burn(2.8,1.75),stagger()],terrain:topo("fissures",3.35,{duration:16,depth:.25})})),end(field(3,{radius:4.5,duration:6.4,interval:1.6,status:[burn(1.2,.9)],terrain:topo("scorch",4.5,{duration:36})}))),
  ],
  EW:[
    spell("Mud Bolt","A wet impact slows its target.",bolt(10,{speed:12,radius:.35,status:[wet(),slow(2.35,.37)]})),
    spell("Clay Bind","Sticky clay briefly roots the target.",bolt(12,{speed:10,radius:.42,status:[root(2.3),wet()]})),
    spell("Root Spear","Roots erupt beneath the aimed location.",area(24,{radius:1.45,delay:.48,status:[root(2.2),stagger(.55)]})),
    spell("Mire Eruption","Bursting mud creates a slowing patch.",area(22,{radius:2.65,delay:.4,push:.8,status:[stagger()]}),field(0,{radius:3.1,duration:6.2,interval:.7,status:[wet(1.8),slow(1.22,.52)]})),
    spell("Verdant Quake","Root and stone ridges erupt in succession and leave living cover.",wave(27,{range:11,width:3.05,speed:4,status:[root(1.5),stagger()],terrain:topo("ridge",1.25,{height:.38,duration:8})}),end(area(12,{radius:2.75,delay:.35,status:[root(2.15)],terrain:topo("cover",2.45,{height:.65,duration:11})}))),
  ],
  AA:[
    spell("Air Needle","A tight and fast pressure shot.",bolt(12,{speed:25,radius:.13,range:15,push:.65,wind:true})),
    spell("Vortex Bolt","Pull in nearby enemies on impact.",bolt(9,{speed:15,range:12}),end(area(11,{radius:2.55,push:-1.15}))),
    spell("Echo Blast","A pressure impact echoes after a short delay.",area(23,{radius:2.5,push:.8}),area(14,{radius:2.65,push:.5,delay:.85})),
    spell("Gale Front","A wider advancing wind front shoves foes aside and scatters incoming shots.",wave(27,{range:19,width:4.25,speed:8.3,push:2.50,status:[stagger(.65)],loose:true,wind:true})),
    spell("Storm Eye","A vortex repeatedly pulls and releases enemies as it slows them.",field(8,{radius:4,duration:4.9,interval:1,push:-1,status:[slow(1.3,.43)]}),field(4,{radius:3.2,duration:4.1,delay:.53,interval:1,push:.92,status:[slow(1.2,.38)]})),
  ],
  AF:[
    spell("Static Dart","Strike with a tiny electrical dart.",line(12,{range:4.2,width:.3,status:[stagger(.34)]})),
    spell("Thunderbolt","A lightning strike briefly staggers.",area(23,{radius:1.15,delay:.22,status:[stagger(.95)]})),
    spell("Arcing Lance","A lightning lance jumps between nearby enemies.",line(16,{range:9,width:.55,status:[stagger(.48)]}),hit(chain(14,{range:3.7,count:3,falloff:.67,status:[stagger(.5)]}))),
    spell("Thunderstorm","Timed lightning strikes hit a marked area.",field(12,{radius:3.6,duration:4.65,delay:.47,interval:1.18,pulses:4,status:[stagger(.5)]})),
    spell("Entropy Tempest","A moving storm alternates lightning and ash that suppresses healing.",wave(16,{range:11,width:3.7,speed:4.45,status:[stagger(.7)]}),along(area(7,{radius:2.2,interval:1.1,status:[seal(2.1),aim(1.5)]})),along(area(10,{radius:1.7,interval:1.1,delay:.53,status:[stagger(.65)]}))),
  ],
  AW:[
    spell("Freezing Spray","A cone of icy spray chills and slows.",cone(10,{range:4.1,angle:1.1,status:[slow(2.4,.42),wet()]})),
    spell("Ice Orb","The orb shatters into ice fragments.",bolt(13,{range:11,radius:.42,status:[slow(1.4,.27)]}),end(scatter(5,{count:6,spread:6.28,range:3.4,status:[slow(1.5,.33)]}))),
    spell("Hail Lance","A piercing lance triggers a delayed hail burst.",bolt(19,{range:15,pierce:4,speed:17,status:[slow(1.55,.34)]}),end(area(13,{radius:2.6,delay:.85,status:[slow(2.35,.45)],terrain:topo("frost",2.4,{duration:6})}))),
    spell("Blizzard Front","A moving snowstorm slows and damages targets.",wave(24,{range:12,width:4.3,speed:4.3,status:[slow(2.35,.52)]}),along(area(4,{radius:1.6,interval:.7,status:[slow(1.15,.35)],terrain:topo("frost",1.35,{duration:6})}))),
    spell("Chronal Monsoon","Recurring rain and frost repeatedly slow enemies.",field(8,{radius:4.25,duration:6,interval:.9,status:[wet(1.5),slow(1.2,.52)]}),field(3,{radius:3.2,duration:5.5,delay:.48,interval:.9,status:[slow(1.12,.49)],terrain:topo("frost",3.2,{duration:8})})),
  ],

  FF:[
    spell("Cinder Bolt","A burning projectile leaves heated cinders.",bolt(12,{speed:14,status:[burn(2.5,1.3),spark]})),
    spell("Flame Orb","An orb releases an explosive fireburst.",bolt(10,{range:12,radius:.43}),end(area(15,{radius:2.4,status:[burn(2.8,1.5),spark]}))),
    spell("Ash Lance","A piercing burst leaves a damaging ash trail.",bolt(21,{pierce:5,range:14,radius:.3,status:[burn()]}),along(field(3,{radius:.7,interval:1,duration:1.8,status:[aim(1.2,.3),seal(.8,.45)]}))),
    spell("Funeral Pyre","Occupying the burning area suppresses healing.",field(9,{radius:3.1,duration:5.6,interval:.8,status:[seal(1.15),burn(1.65,1.4),spark]})),
    spell("Ashfall Nova","An expanding blast creates several burning patches.",area(23,center({radius:2.1,push:.65,status:[burn()]})),area(18,center({radius:4.7,innerRadius:2,delay:.45,push:1.25,status:[burn()]})),scatter(4,{count:6,spread:6.28,range:5.4,speed:6,trail:field(4,{radius:.91,duration:2.3,interval:.8,status:[burn(1.6,1.3)]})})),
  ],
  FW:[
    spell("Steam Jet","A scalding cone up close.",cone(13,{range:3.5,angle:.88,status:[wet(1.7),burn(1.4,1.15)]})),
    spell("Scalding Orb","Impact bursts into hot spray.",bolt(14,{range:11,radius:.37}),end(area(11,{radius:2,push:.7,status:[burn(2,1.35),wet()]}))),
    spell("Boiling Geyser","An eruption launches and staggers on the marked spot.",area(25,{radius:2.05,delay:.4,push:1.05,status:[stagger(1.6),burn(2.1,1.3)],terrain:topo("ripple",1.8,{height:.25,duration:.75})})),
    spell("Thermal Wave","Expanding hot water leaves chilling vapor behind.",wave(24,{range:9.7,width:3.7,speed:6,push:1.2,status:[burn(2.1,1.45),wet()]}),along(field(2,{radius:1.3,duration:2.4,interval:.8,delay:.4,status:[slow(1.2,.43)]}))),
    spell("Crucible Cloud","Steam condenses, then flashes into repeated scalding bursts.",field(2,{radius:4,duration:5.6,interval:1.25,status:[wet(1.55),slow(1.2,.37)]}),field(12,{radius:3.2,delay:.65,duration:4.8,interval:1.25,status:[burn(1.7,1.45),stagger(.4)]})),
  ],
  WW:[
    spell("Water Lance","A narrow water-pressure shot pushes back its target.",bolt(13,{range:13,speed:18,radius:.22,push:.75,status:[wet()]})),
    spell("Pressure Orb","The orb bursts outward on impact.",bolt(12,{range:12,speed:11,radius:.44}),end(area(12,{radius:2.45,push:1.45,status:[wet()]}))),
    spell("Whirlpool","A current draws enemies inward.",field(7,{radius:2.95,duration:4.1,interval:.85,push:-.69,status:[wet(1.5),slow(1.15,.31)]})),
    spell("Tidal Surge","A broad traveling tide pushes enemies.",wave(28,{range:13,width:4.6,speed:6,push:1.55,status:[wet()]})),
    spell("Wellspring Flood","A spreading flood pushes enemies and provides limited regeneration.",wave(24,{range:13,width:4.75,speed:5.2,push:1.27,heal:9,healBudget:24,healMode:"regen",status:[wet()]}),end(field(3,{radius:3.8,duration:4.8,interval:1.25,push:.5,heal:3,healBudget:12,healMode:"regen",status:[wet(1.45)]}))),
  ],
};

/** Rows use the repeated-element-first spelling for readability; lookup is canonicalized below. */
export const THREE_CANTRIP_CATALOGUE = {
  EEE:[
    spell("Granite Spike","A dense spike pierces multiple targets.",bolt(16,{range:13,radius:.22,speed:16,pierce:3})),
    spell("Shard Cluster","The projectile splits after its first impact.",bolt(15,{range:11,radius:.31}),hit(scatter(11,{count:4,spread:1.65,range:5,radius:.16,pierce:1}))),
    spell("Gravity Crush","Downward force briefly pins enemies in a tight area.",area(27,{radius:2.45,delay:.37,status:[root(2.3),stagger(.8)]})),
    spell("Faultline","A long rupture erupts in order.",wave(29,{range:15,width:1.55,speed:5.6,status:[stagger(1.1)],terrain:topo("ripple",1.2,{duration:.85,height:.45})})),
    spell("Mountain Teeth","Staggered stone rows strike and remain as temporary barriers.",wave(26,{range:10,width:3.5,speed:3.9,terrain:topo("cover",1.18,{duration:9,height:.67}),status:[stagger()]}),wave(22,{range:11,width:2.55,speed:5.5,delay:.8,headingOffset:.4,terrain:topo("ridge",1.2,{duration:11,height:.59}),status:[root(1.05)]}),wave(16,{range:11,width:2.55,speed:5.5,delay:1.32,headingOffset:-.4,terrain:topo("ridge",1.2,{duration:11,height:.59})})),
  ],
  AAA:[
    spell("Razor Gust","A narrow cutting wind.",line(15,{range:8,width:.4,push:.55})),
    spell("Compression Bolt","Compressed air bursts outward.",bolt(13,{speed:19,range:12,radius:.19}),end(area(17,{radius:2.1,push:1.25}))),
    spell("Reverberation","Pressure strikes twice again, weakening with each echo.",area(25,{radius:2.45,push:.7}),area(16,{radius:2.5,delay:.67,push:.47}),area(9,{radius:2.55,delay:1.49,push:.3})),
    spell("Cyclone Cage","Rotating winds obstruct escape.",field(8,{radius:3.1,duration:4.5,interval:.71,push:-.75,status:[slow(1.08,.58)]}),field(0,{radius:3.35,innerRadius:2.45,duration:4.3,interval:.72,delay:.36,push:-1.05,status:[root(.5)]})),
    spell("Timebreak Gale","A moving storm releases staggered pressure and slowing pulses.",wave(23,{range:12,width:4.2,speed:4.5,push:1.4}),along(area(7,{radius:2.3,interval:.78,status:[slow(1.35,.56)]})),along(area(6,{radius:1.55,delay:.39,interval:.78,push:.7,status:[stagger(.6)]}))),
  ],
  FFF:[
    spell("White Ember","A concentrated shot of white fire.",bolt(15,{range:12,speed:18,status:[burn(2.75,1.5),spark]})),
    spell("Flashburst","A compact blast of heat follows impact.",bolt(13,{range:11,speed:18}),end(area(17,{radius:1.85,status:[burn(2.15,1.7),stagger(.48)]}))),
    spell("Cinder Swarm","Several embers pursue enemies within a limited range.",scatter(10,{count:6,range:7,speed:9,spread:1.7,homing:4.2,status:[burn(2.4,1.35),spark]})),
    spell("Black Pyre","Persistent fire suppresses healing.",field(9,{radius:3.45,duration:6,interval:.8,status:[seal(1.3),burn(1.55,1.85),spark],terrain:topo("scorch",3.45,{duration:12})})),
    spell("Ashfall Inferno","A fiery eruption becomes a drifting cloud of embers and ash.",area(27,{radius:3.1,push:1.05,status:[burn(3.45,1.9),stagger(.6)]}),wave(15,{range:9,width:4.35,speed:2.4,delay:.55,status:[seal(2.2),aim(1.8,.35)]}),along(field(4,{radius:1.6,duration:2.1,interval:1,delay:.35,status:[burn(1.45,1.35),aim(1.1)]}))),
  ],
  WWW:[
    spell("Pressure Needle","A thin penetrating water shot.",bolt(16,{range:14,radius:.17,speed:19,pierce:3,status:[wet()]})),
    spell("Compression Sphere","A sphere pulls inward before bursting outward.",bolt(10,{range:12,radius:.38}),end(area(10,{radius:2.6,push:-1.18,status:[wet()]})),end(area(15,{radius:2.3,push:1.35,delay:.64,status:[stagger(.65)]}))),
    spell("Undertow","A low current drags targets along its path.",wave(23,{range:11,width:2.75,speed:5.25,push:1.22,pushDirection:"travel",status:[slow(1.6,.37),wet()]})),
    spell("Floodfront","A broad wave leaves a following current.",wave(25,{range:13,width:4.75,speed:6.8,push:1.35,status:[wet(4)]}),wave(13,{range:11,width:3.5,speed:4.08,delay:.65,push:.9,pushDirection:"travel",status:[slow(1.38,.36)]})),
    spell("Wellspring Field","Water pulses push enemies and briefly restore allies.",field(10,{radius:4.05,duration:6.4,interval:1.22,push:.69,heal:4,healBudget:19,healMode:"regen",status:[wet(1.85)]})),
  ],
  EEA:[
    spell("Gravel Dart","An abrasive stone shot blurs aim.",bolt(15,{range:12,speed:16,status:[aim(2.35,.35)]})),
    spell("Orbital Volley","Stones circle before converging on their target.",scatter(10,{anchor:"aim",count:5,orbit:2.7,inward:true,delay:.64,spread:6.28,range:4.5})),
    spell("Gravity Spike","The impact anchors nearby enemies.",bolt(20,{range:13,speed:15}),end(area(11,{radius:2.7,status:[root(2.2),stagger(.45)]}))),
    spell("Sand Prison","Sanding wind and low ridges restrict escape.",field(7,{radius:3.45,duration:5.2,interval:.85,push:-.5,status:[aim(1.33,.38),slow(1.25,.48)],terrain:topo("ridge",3.25,{duration:7,height:.38,ring:true})})),
    spell("Accretion Storm","Gather debris and collapse it inward.",field(6,{radius:4.6,duration:3.8,interval:.8,push:-.75,status:[aim(1.35)]}),area(30,{radius:2.15,delay:3.9,push:-.8,status:[stagger(1.4)]})),
  ],
  EEF:[
    spell("Slag Dart","Molten stone leaves burning flecks.",bolt(16,{range:12,status:[burn(2.3,1.45),spark]})),
    spell("Basalt Meteor","Heavy impact scatters heated fragments.",bolt(19,{range:15,radius:.65,pierce:3,speed:11}),end(scatter(9,{count:5,spread:3.25,range:4.7,status:[burn(1.9,1.5)]}))),
    spell("Obsidian Bolide","A forward shockwave carries obsidian fragments.",bolt(20,{range:16,radius:.59,pierce:4,speed:12}),end(wave(19,{range:9,width:3,speed:5.4,push:.85,status:[stagger()],terrain:topo("ripple",1.3,{height:.43,duration:.88})}))),
    spell("Volcanic Asteroid","Impact opens a small series of lava fissures.",bolt(0,{range:21,radius:.81,speed:12,trajectory:"steep",height:8.2}),end(area(27,{radius:3.75,push:1.12,status:[burn(3.1,1.75)],terrain:topo("crater",3.75,{depth:1.04,height:.34,asymmetric:true,expose:true})})),end(line(12,{range:7.3,width:1,delay:.56,pulses:3,interval:.89,status:[burn(2,1.45)],terrain:topo("fissures",2.9,{duration:10,depth:.26})}))),
    spell("Caldera Burst","Several fissure eruptions follow a central upheaval.",area(25,{radius:3,delay:.49,push:1.16,status:[burn(2.7,1.66),stagger(.92)],terrain:topo("fissures",3,{duration:15,depth:.38})}),wave(13,{anchor:"aim",range:7,width:1.5,speed:4.7,delay:1.03,headingOffset:.53,status:[burn(1.7,1.53)],terrain:topo("fissures",1.5,{duration:11,depth:.24})}),wave(14,{anchor:"aim",range:8,width:1.6,speed:5.3,delay:1.61,headingOffset:-.47,status:[burn(1.85,1.55)],terrain:topo("fissures",1.5,{duration:12,depth:.24})})),
  ],
  EEW:[
    spell("Clay Pellet","Sticky clay slows targets.",bolt(14,{range:11,radius:.32,status:[slow(2.5,.48),wet()]})),
    spell("Rooting Stone","A lodged stone sprouts binding roots.",bolt(15,{range:13,radius:.35}),end(area(1,{radius:1.75,delay:.38,status:[root(2.1)]}))),
    spell("Stonewood Spear","A mineral-hard root pierces a line.",line(25,{range:10,width:.54,push:.8,status:[stagger(.92)]})),
    spell("Living Rampart","Root-and-stone ridges advance and push enemies aside.",wave(26,{range:11,width:3.5,speed:4.7,push:1.37,terrain:topo("ridge",1.4,{height:.52,duration:8}),status:[root(.82)]})),
    spell("Garden of Stone","Rooted pillars erupt in sequence and form cover.",field(13,{radius:3.7,delay:.45,duration:3.95,interval:1.1,pulses:4,status:[root(1.1),stagger()],terrain:topo("cover",3.5,{height:.62,duration:11,pillars:true})})),
  ],
  AAE:[
    spell("Skipping Stone","A projectile ricochets a limited number of times.",bolt(14,{range:15,radius:.28,speed:15,bounces:3})),
    spell("Echo Rock","A stone impact repeats as a delayed pressure blast.",bolt(18,{range:12}),end(area(14,{radius:2.35,delay:.7,push:1.1}))),
    spell("Temporal Anchor","An impact leaves a lingering slow field.",bolt(19,{range:13}),end(field(3,{radius:2.8,duration:3.5,interval:.78,status:[slow(1.2,.56)]}))),
    spell("Oscillating Fault","A rupture travels forward, then returns.",wave(28,{range:10,width:2.15,speed:6,status:[stagger()],terrain:topo("ripple",1.4,{duration:.7,height:.34})}),end(wave(16,{range:10,width:2.15,speed:7.05,delay:.32,reverse:true,terrain:topo("ripple",1.5,{duration:.7,height:.33})}))),
    spell("Horizon Shear","Offset ruptures activate across the ground in sequence.",wave(24,{range:13,width:2.4,speed:5.4,headingOffset:-.53,terrain:topo("ripple",1.43,{height:.42,duration:.91}),status:[stagger(.85)]}),wave(24,{range:13,width:2.4,speed:5.25,delay:.85,headingOffset:.37,terrain:topo("ripple",1.43,{height:.4,duration:.9}),status:[stagger(.85)]}),wave(17,{range:12,width:2.05,speed:6,delay:1.55,terrain:topo("fissures",1.25,{depth:.17,duration:8})})),
  ],
  AAF:[
    spell("Spark Needle","A very fast electrical projectile.",bolt(15,{range:14,speed:25,radius:.14,status:[stagger(.37)]})),
    spell("Forked Bolt","The initial bolt splits between a few targets.",bolt(15,{range:13,speed:19}),hit(chain(12,{count:2,range:3.5,falloff:.68,status:[stagger(.45)]}))),
    spell("Resonance Arc","A delayed electrical hit repeats.",chain(24,{anchor:"aim",count:2,range:3.7,falloff:.55}),chain(15,{anchor:"aim",delay:.82,count:2,range:3.25,falloff:.57,status:[stagger(.5)]})),
    spell("Thunderclap Front","A broad traveling wave shocks and staggers.",wave(28,{range:12,width:4.7,speed:7.65,push:1.25,status:[stagger(1.1)]})),
    spell("Tempest Clock","Telegraphed lightning strikes sequentially and repeatedly.",field(0,{radius:4.1,duration:5.4,interval:1.38,telegraph:true}),field(16,{radius:4.05,delay:.56,duration:4.75,interval:1.38,pulses:4,status:[stagger(.64)],pattern:"spiral"})),
  ],
  AAW:[
    spell("Rime Needle","A chilled needle slows its target.",bolt(15,{range:13,speed:22,radius:.16,status:[slow(2.4,.5)]})),
    spell("Freezing Vortex","A moving frost spiral pulls enemies inward.",wave(18,{range:10,width:2.85,speed:4.85,push:-1.08,status:[slow(2,.45),wet()]})),
    spell("Delayed Hail","Suspended ice fragments fall after a delay.",area(0,{radius:3.1,telegraph:true}),area(26,{radius:3.1,delay:1.15,status:[slow(2.3,.48)],terrain:topo("frost",2.9,{duration:8})})),
    spell("Winter Cyclone","Traveling winds gather and chill enemies.",wave(26,{range:11,width:4,speed:4.6,push:-1.18,status:[slow(2.2,.52),wet()]}),along(area(5,{radius:2.2,interval:.73,push:-.45,status:[slow(1.05,.34)]}))),
    spell("Suspended Tempest","Timed hail waves strike through slowing winds.",field(3,{radius:4.25,duration:6.2,interval:.8,push:-.4,status:[slow(1.3,.51)]}),field(14,{radius:3.65,duration:5.25,delay:.86,interval:1.53,pulses:4,status:[stagger(.6),slow(1.5,.53)],terrain:topo("frost",3.3,{duration:9})})),
  ],

  FFE:[
    spell("Cinderstone","Brittle burning stone.",bolt(16,{range:11,radius:.31,status:[burn(2.5,1.45),spark]})),
    spell("Inferno Meteor","A heavy meteor trails damaging flame.",bolt(20,{range:16,radius:.62,pierce:3,speed:11}),along(field(3,{radius:.93,duration:2.8,interval:.98,status:[burn(1.3,1.32),spark]}))),
    spell("Ash Bolide","A shockwave spreads hot ash forward.",bolt(19,{range:16,radius:.63,pierce:3,speed:12}),end(wave(15,{range:9.5,width:3.6,speed:5.75,push:.65,status:[burn(2.45,1.8),aim(1.82,.32)]}))),
    spell("Scorched Asteroid","The impact leaves burning ground that suppresses healing.",bolt(0,{range:20,radius:.71,speed:12,trajectory:"steep",height:7}),end(area(32,{radius:3.6,push:1.1,status:[stagger(.8)],terrain:topo("crater",3.6,{height:.35,depth:.85,asymmetric:true,expose:true})})),end(field(5,{radius:3.55,duration:6.3,interval:1,status:[burn(1.5,1.4),seal(1.45)],terrain:topo("scorch",3.55,{duration:22})}))),
    spell("Black Sun Impact","A delayed eruption leaves lingering, harmful ash.",area(0,{radius:4,telegraph:true}),area(35,{radius:4,delay:1.12,push:1.3,status:[burn(2.9,1.85),stagger(1.03)],terrain:topo("scorch",4.1,{duration:20})}),field(5,{radius:4.15,duration:5.9,delay:1.45,interval:1.1,status:[seal(1.38),aim(1.35,.39)]})),
  ],
  FFA:[
    spell("Ember Needle","Wind drives a narrow burning shot.",bolt(15,{range:13,speed:23,radius:.16,status:[burn(2.5,1.4),spark]})),
    spell("Fire Vortex","A moving whirlwind draws enemies into flame.",wave(18,{range:10,width:2.55,speed:4.95,push:-.65,status:[burn(2.6,1.55)]}),along(area(4,{radius:1.35,interval:.65,status:[spark]}))),
    spell("Ash Lance","A penetrating blast leaves a harmful ash trail.",bolt(23,{range:16,radius:.28,pierce:5,speed:16,status:[burn()]}),along(field(4,{radius:.8,duration:2,interval:.78,status:[aim(1.25,.34),seal(.98,.5)]}))),
    spell("Cinder Tempest","A broad moving storm distributes burning embers.",wave(24,{range:11,width:4.3,speed:4.8,status:[burn(2.5,1.55)]}),along(scatter(5,{count:3,spread:2.05,range:4.5,interval:.95,status:[burn(2,1.5)]}))),
    spell("Funeral Gale","A traveling ash front actively suppresses healing.",wave(30,{range:13,width:4.5,speed:5.2,push:.8,status:[seal(3.8),burn(2.75,1.65)]}),along(field(3,{radius:1.65,duration:2.6,interval:1.15,status:[seal(1.35),aim(1.2,.36)]}))),
  ],
  FFW:[
    spell("Scalding Drop","A hot drop leaves a wet patch.",bolt(14,{range:9,radius:.34,status:[wet(2.2)]}),end(field(3,{radius:1.12,duration:2.1,interval:1,status:[burn(1,1.25),wet(1.5)]}))),
    spell("Steam Burst","The impact yields a forceful scalding cloud.",bolt(14,{range:11}),end(area(17,{radius:2.5,push:1.2,status:[burn(2,1.4),wet()]}))),
    spell("Boiler Lance","A penetrating jet of pressure and heat.",line(25,{range:10,width:.64,push:.68,status:[burn(2.6,1.7),stagger(.65)]})),
    spell("Furnace Geyser","Repeated scalding eruptions strike the marked location.",field(13,{radius:2.65,duration:4.35,delay:.42,interval:1.12,pulses:4,push:.82,status:[stagger(),burn(1.65,1.52)],terrain:topo("ripple",1.3,{duration:.6,height:.23})})),
    spell("Boiler Heart","A superheated pool emits timed steam explosions.",field(3,{radius:3.55,duration:6,interval:.85,status:[wet(1.4),burn(1.3,1.3)]}),field(18,{radius:2.95,duration:5.2,delay:.9,interval:1.45,pulses:4,push:.9,status:[stagger(.72),burn(1.65,1.42)]})),
  ],
  WWE:[
    spell("Silt Ball","Heavy sediment slows the target.",bolt(15,{range:10,radius:.41,speed:10,status:[slow(2.8,.43),wet()]})),
    spell("Mud Torrent","A continuing mud stream drags enemies.",cone(7,{range:5.8,angle:.66,duration:2.25,interval:.52,pulses:5,push:.5,pushDirection:"travel",status:[slow(.9,.4),wet(1.9)]})),
    spell("Root Geyser","An eruption raises binding roots.",area(25,{radius:2.35,delay:.53,push:.62,status:[root(2.38),stagger(.68)],terrain:topo("ripple",1.95,{height:.25,duration:.82})})),
    spell("Marsh Wave","A spreading mire pushes and slows.",wave(24,{range:11,width:4.75,speed:4.12,push:1.1,status:[slow(2.9,.49),wet()]}),along(field(0,{radius:1.2,duration:2.8,interval:.72,status:[slow(1.18,.39),wet(1.5)]}))),
    spell("Delta Bloom","Branching currents and roots create a slowing field.",wave(20,{range:9.5,width:2.65,speed:4.7,headingOffset:.45,push:.8,status:[wet(),root(1.25)]}),wave(20,{range:9.5,width:2.65,speed:4.7,headingOffset:-.45,push:.8,status:[wet(),root(1.25)]}),field(5,{radius:3.45,duration:5.9,delay:1.1,interval:1,status:[slow(1.35,.48),wet(1.3)]})),
  ],
  WWA:[
    spell("Rain Needle","A swift pointed rain shot.",bolt(15,{range:14,speed:25,radius:.15,status:[wet()]})),
    spell("Waterspout","A moving vortex staggers targets.",wave(20,{range:10,width:2.25,speed:4.6,push:-.62,status:[stagger(1.2),wet()]})),
    spell("Vital Rain","Rain damages enemies and restores nearby allies.",field(9,{radius:3.15,duration:3.5,delay:.26,interval:1.04,heal:4,healBudget:16,status:[wet(1.45)]})),
    spell("Monsoon","Wind and driving rain push targets across an area.",wave(29,{range:13,width:4.6,speed:5.7,push:1.72,pushDirection:"travel",status:[wet(3.5),stagger(.55)]})),
    spell("River of Hours","A current pushes enemies and briefly accelerates allies.",wave(29,{range:14,width:4.25,speed:4.7,push:1.42,pushDirection:"travel",status:[wet(),slow(1.4,.36)],allyStatus:[haste(3.2,.34)]})),
  ],
  WWF:[
    spell("Thermal Jet","A close jet of hot water.",line(16,{range:5,width:.43,push:.55,status:[burn(1.5,1.5),wet()]})),
    spell("Cleansing Orb","Scald enemies and cleanse one minor condition from allies.",bolt(13,{range:12,radius:.47}),end(area(13,{radius:2.55,cleanse:1,status:[burn(1.7,1.4),wet()]}))),
    spell("Spring Geyser","The eruption leaves a restorative pool.",area(23,{radius:2.55,delay:.45,push:.85,status:[burn(1.9,1.35),stagger(.72)]}),field(0,{radius:2.2,duration:4.4,delay:.62,interval:.93,heal:4,healBudget:16,healMode:"regen"})),
    spell("Renewal Flood","The flood pushes enemies and restores allies gradually.",wave(27,{range:12,width:4.3,speed:5.1,push:1.35,heal:8,healBudget:26,healMode:"regen",status:[wet(3.65)]})),
    spell("Springtide","Outward pulses scald enemies, cleanse allies and aid recovery.",area(21,{radius:2.35,cleanse:1,heal:5,healBudget:17,healMode:"regen",status:[burn(1.9,1.65)]}),area(14,{radius:4.5,innerRadius:2.2,delay:.55,push:1,cleanse:1,heal:5,healBudget:10,healMode:"regen",status:[burn(1.65,1.4),wet()]}),field(4,{radius:4,duration:3.85,delay:1.1,interval:1.22,heal:3,healBudget:8,healMode:"regen",status:[wet(1.4)]})),
  ],
  EAF:[
    spell("Charged Pebble","A stone projectile's impact releases an electrical arc.",bolt(14,{range:12,speed:16}),hit(chain(10,{count:2,range:3.05,status:[stagger(.48)]}))),
    spell("Thunder Meteor","A heavy projectile explodes into a thunderclap.",bolt(18,{range:15,radius:.63,speed:11,pierce:3}),end(area(14,{radius:2.8,push:.95,status:[stagger(.92)]}))),
    spell("Storm Bolide","A traveling meteor arcs electricity to nearby enemies.",bolt(20,{range:16,radius:.65,speed:10,pierce:5}),along(chain(10,{count:2,range:2.75,interval:.55,status:[stagger(.46)]})),end(area(13,{radius:2.85,push:.82}))),
    spell("Thunderfall","Lightning strikes along the impact's ground fissures.",bolt(13,{range:16,radius:.5,speed:14}),end(wave(24,{range:10,width:2.7,speed:7.5,status:[stagger(1.1)],terrain:topo("fissures",1.4,{depth:.23,duration:12})}))),
  ],
  EAW:[
    spell("Thorn Dart","A wind-accelerated mineral thorn.",bolt(17,{range:14,speed:19,radius:.16,pierce:1})),
    spell("Seedstorm","Scattered seed impacts sprout slowing roots.",scatter(9,{count:5,range:8,spread:1.4}),end(field(0,{radius:1,duration:2.8,interval:.75,status:[slow(1.2,.48)],terrain:topo("ridge",.65,{height:.22,duration:5})}))),
    spell("Root Cyclone","A vortex pulls enemies across erupting roots.",field(7,{radius:3.45,duration:3.7,interval:.65,push:-.73}),field(11,{radius:2.3,duration:3.35,delay:.44,interval:.92,status:[root(.9),stagger(.55)]})),
    spell("Living Monsoon","Wind and rain drive sequential root eruptions.",wave(24,{range:12,width:4.25,speed:4.4,push:.55,status:[wet()]}),along(area(12,{radius:1.6,delay:.47,interval:.62,status:[root(1.37)],terrain:topo("ridge",1.1,{height:.29,duration:7})}))),
  ],
  EFW:[
    spell("Ceramic Bolt","Heated clay shatters on impact.",bolt(15,{range:12,radius:.3}),end(scatter(5,{count:4,range:3.75,spread:3,status:[burn(1.4,1.17)]}))),
    spell("Boiling Clay","Sticky clay scalds and slows.",bolt(19,{range:11,radius:.45,status:[slow(2.85,.51),burn(2,1.5)]})),
    spell("Obsidian Spray","Cooled molten shards pierce a broad cone.",scatter(10,{count:6,range:7.25,spread:1.4,pierce:2,radius:.16,speed:16})),
    spell("Steam Caldera","Steam vents alternate with hardening crust.",field(13,{radius:3.9,duration:4.2,interval:1.27,push:.9,status:[burn(1.55,1.5),stagger(.65)],terrain:topo("ripple",2.6,{duration:.76,height:.21})}),field(4,{radius:3.5,duration:4.15,delay:.63,interval:1.27,status:[root(.73),slow(1.2,.44)],terrain:topo("ridge",3.35,{height:.35,duration:6})})),
  ],
  AFW:[
    spell("Steam Spark","A scalding projectile releases an electric arc.",bolt(13,{range:12,radius:.3,status:[burn(1.72,1.35),wet()]}),hit(chain(11,{count:2,range:3.25,status:[stagger(.55)]}))),
    spell("Thermal Vortex","Hot and cold currents draw enemies inward.",field(7,{radius:3.05,duration:3.3,interval:.68,push:-.67,status:[burn(1.37,1.31)]}),field(4,{radius:2.5,duration:2.8,delay:.34,interval:.68,push:-.56,status:[slow(1.13,.5),wet(1.38)]})),
    spell("Storm Surge","An electrically charged wave pushes targets.",wave(25,{range:12,width:3.85,speed:6.9,push:1.24,status:[stagger(.94),wet()] }),along(chain(7,{count:2,range:2.05,interval:.9,status:[stagger(.55)]}))),
    spell("Season Squall","Hot and cold fronts alternate burning and slowing.",wave(23,{range:11,width:4.1,speed:5.8,status:[burn(2.35,1.55)]}),wave(15,{range:10,width:3.95,speed:5.4,delay:.66,status:[slow(2.8,.56),wet()]}),wave(12,{range:9,width:3.6,speed:5.1,delay:1.32,status:[burn(2.25,1.4)]})),
  ],
};

const elementIndex = Object.fromEntries(ELEMENTAL_LETTERS.map((letter,i)=>[letter,i]));
const physicalNames = {E:"earth",A:"air",F:"fire",W:"water"};
const profileNames = {
  E:"Geomorphic",A:"Gale",F:"Flame",W:"Current",
  EE:"Seismic", EA:"Sediment", EF:"Magmatic", EW:"Verdant",
  AA:"Pressure", AF:"Storm", AW:"Frost", FF:"Ashen", FW:"Steam", WW:"Tidal",
  EEE:"Tectonic", AAA:"Chronal", FFF:"Infernal", WWW:"Wellspring",
  EEA:"Accretion", EEF:"Volcanic", EEW:"Stonewood", AAE:"Faultwind", AAF:"Resonant",
  AAW:"Winter", FFE:"Black Sun", FFA:"Wildfire", FFW:"Steam Pressure",
  WWE:"Delta", WWA:"Monsoon", WWF:"Springtide", EAF:"Thunderstone",
  EAW:"Living Storm", EFW:"Steam Caldera", AFW:"Thermal Storm",
};

function normalizeElements(elements) {
  const list=typeof elements==="string" ? Array.from(elements.toUpperCase()) : elements;
  if(!Array.isArray(list)||list.length>3) return null;
  const values=Array.from(list);
  return values.every(key=>typeof key==="string"&&Object.hasOwn(elementIndex,key)) ? values : null;
}

/** Null denotes invalid input; the genuine unshaped recipe is the empty string. */
export function canonicalElementalRecipe(elements) {
  const values=normalizeElements(elements);
  return values===null ? null : values.sort((a,b)=>elementIndex[a]-elementIndex[b]).join("");
}

const makeProfile=(key,name)=>{
  const weights={};
  for(const letter of key){
    const element=physicalNames[letter];
    weights[element]=(weights[element]||0)+1;
  }
  for(const element of Object.keys(weights)) weights[element]/=key.length;
  const id=name.toLowerCase().replaceAll(" ","-");
  return Object.freeze({id,name,weights:Object.freeze(weights)});
};
export const ELEMENTAL_PROFILES = Object.freeze(Object.fromEntries(Object.entries(profileNames).map(([key,name])=>{
  const canonical=canonicalElementalRecipe(key);
  return [canonical,makeProfile(canonical,name)];
})));

export const ELEMENTAL_GOLEM_TABLE = {
  EEA:["striding-bastion","Striding Bastion"], EEF:["magma-colossus","Magma Colossus"], EEW:["clay-warden","Clay Warden"],
  EAF:["cinderwheel","Cinderwheel Golem"], EFA:["cinderwheel","Cinderwheel Golem"],
  EAW:["grove-sentinel","Grove Sentinel"], EWA:["grove-sentinel","Grove Sentinel"],
  EFW:["geyser","Geyser Golem"], EWF:["geyser","Geyser Golem"],
  AAE:["slipstream-guardian","Slipstream Guardian"], AAF:["flashfire-tempest","Flashfire Tempest"], AAW:["quickening-gale","Quickening Gale"],
  AEF:["ashstorm","Ashstorm Golem"], AFE:["ashstorm","Ashstorm Golem"],
  AEW:["siltveil","Siltveil Golem"], AWE:["siltveil","Siltveil Golem"],
  AFW:["steamwisp","Steamwisp Golem"], AWF:["steamwisp","Steamwisp Golem"],
  FFE:["obsidian-pyre","Obsidian Pyre"], FFA:["wildfire","Wildfire Golem"], FFW:["pale-pyre","Pale Pyre"],
  FEA:["riftflame","Riftflame Golem"], FAE:["riftflame","Riftflame Golem"],
  FEW:["kilnheart","Kilnheart Golem"], FWE:["kilnheart","Kilnheart Golem"],
  FAW:["phoenix","Phoenix Golem"], FWA:["phoenix","Phoenix Golem"],
  WWE:["mire-warden","Mire Warden"], WWA:["rimecurrent","Rimecurrent Golem"], WWF:["renewal-tide","Renewal Tide"],
  WEA:["undertow","Undertow Golem"], WAE:["undertow","Undertow Golem"],
  WEF:["hotspring","Hotspring Golem"], WFE:["hotspring","Hotspring Golem"],
  WAF:["stormheart","Stormheart Golem"], WFA:["stormheart","Stormheart Golem"],
};
export function elementalGolemId(elements) {
  const values=normalizeElements(elements);
  if(values?.length!==3||values[2]===values[0]||values[2]===values[1]) return null;
  return ELEMENTAL_GOLEM_TABLE[values.join("")]?.[0]??null;
}

function freezeTree(obj){
  if(obj===null||typeof obj!=="object"||Object.isFrozen(obj))return obj;
  Object.values(obj).forEach(freezeTree);
  return Object.freeze(obj);
}
freezeTree(ELEMENTAL_GOLEM_TABLE);
freezeTree(SINGLE_CANTRIP_CATALOGUE);
freezeTree(TWO_CANTRIP_CATALOGUE);
freezeTree(THREE_CANTRIP_CATALOGUE);
export const ELEMENTAL_OFFENSIVE_CATALOGUE = Object.freeze(Object.fromEntries(
  [...Object.entries(SINGLE_CANTRIP_CATALOGUE),...Object.entries(TWO_CANTRIP_CATALOGUE),...Object.entries(THREE_CANTRIP_CATALOGUE)]
    .map(([ingredients,casts])=>[canonicalElementalRecipe(ingredients),casts])
));

function completedTier(seconds,thresholds) {
  for(let i=thresholds.length-1;i>=0;i--) if(seconds>=thresholds[i]) return i+1;
  return 0;
}

/**
 * This resolver is pure, with no HUD rounding and no reduced-ingredient fallback.
 * Passing a focus enforces its capacity/limits; callers should use their locked
 * focus. Omitted focus is useful for previewing the catalogue, but never summons.
 */
export function resolveElementalOutcome(input, fundedSeconds, {focus,interrupted=false,dualWands=false}={}) {
  if(focus==="hands") focus="bare";
  const elements=normalizeElements(input);
  const activeFocus=focus===undefined ? null : ((typeof focus==="string"&&Object.hasOwn(ELEMENTAL_FOCUSES,focus))?ELEMENTAL_FOCUSES[focus]:null);
  const recipe=elements===null?null:canonicalElementalRecipe(elements);
  const rawSeconds=typeof fundedSeconds==="number"&&Number.isFinite(fundedSeconds)?Math.max(0,fundedSeconds):0;
  const seconds=activeFocus?Math.min(rawSeconds,activeFocus.maxSeconds):rawSeconds;
  const base={elements:elements||[],recipe,fundedSeconds:seconds,profile:ELEMENTAL_PROFILES[recipe]??null,tier:0,threshold:null,effect:null};
  const failed=(name,reason)=>({...base,kind:"failure",name,reason});
  if(elements===null) return failed("Fails: invalid cantrip recipe","invalid-recipe");
  if(focus!==undefined&&!activeFocus) return failed("Fails: unavailable casting focus","invalid-focus");
  if(activeFocus && elements.length>(focus==="wand"&&dualWands?1:activeFocus.capacity)) {
    return failed("Fails: too many cantrips for this focus","focus-capacity");
  }
  if(interrupted&&elements.length<2) return {...base,kind:"cancel",name:elements.length?"Cantrip cancelled":"Mana dissipated",reason:"interrupted"};
  if(!elements.length){
    const tier=completedTier(seconds,LIGHT_THRESHOLDS);
    const effect=ELEMENTAL_GLOW[tier-1];
    return {...base,kind:"light",name:effect.name,tier,threshold:LIGHT_THRESHOLDS[tier-1],effect};
  }
  if(elements.length===1){
    const tier=Math.min(activeFocus?.maxSingleTier??5,completedTier(seconds,SINGLE_THRESHOLDS));
    const {name,effect}=ELEMENTAL_OFFENSIVE_CATALOGUE[recipe][tier-1];
    return {...base,kind:"spell",name,tier,threshold:SINGLE_THRESHOLDS[tier-1],effect};
  }
  const tier=completedTier(seconds,COMPOSITE_THRESHOLDS);
  if(!tier) return failed("Fails: insufficient channel time","insufficient-channel-time");
  if(tier===5&&focus==="grimoire"){
    const golemId=elementalGolemId(elements);
    if(golemId){
      const [,name]=ELEMENTAL_GOLEM_TABLE[elements.join("")];
      return {...base,kind:"golem",name,tier,threshold:20,golemId,primary:elements[0],modifiers:elements.slice(1),upgrades:Math.min(26,Math.floor((seconds-20)/3))};
    }
  }
  // All-distinct three-element families have no offensive fifth tier; when
  // inspecting without a casting focus show their latest offensive precursor.
  const row=ELEMENTAL_OFFENSIVE_CATALOGUE[recipe];
  const last=Math.min(tier,row.length);
  const {name,effect}=row[last-1];
  return {...base,kind:"spell",name,tier:last,threshold:COMPOSITE_THRESHOLDS[last-1],effect};
}
