// Class catalog transcribed from user specification. The kind classification maps described physical techniques to skills; supernatural casts to spells. Element descriptions are the original design text.
export const SUBCLASSES=Object.freeze([
 {
  "id": "cls-bellfounder",
  "name": "Bellfounder",
  "title": "Bellfounder (S)",
  "stat": "strength",
  "alternatives": [],
  "concept": "Frontline juggernaut who fights with suspended chimes, clappers, and concussive harmonics.",
  "core": "",
  "abilities": [
   {
    "id": "cls-bellfounder-01",
    "name": "Iron Clapper",
    "kind": "skill",
    "elements": {
     "E": "knockback resist",
     "A": "+5 ft reach",
     "F": "+1d6 thunder",
     "W": "temp HP on hit"
    }
   },
   {
    "id": "cls-bellfounder-02",
    "name": "Toll of Rust",
    "kind": "skill",
    "elements": {
     "E": "-1 enemy AC",
     "A": "bonus action swing",
     "F": "acid/fire tick",
     "W": "steal 1 AC to self"
    }
   },
   {
    "id": "cls-bellfounder-03",
    "name": "Belfry Brace",
    "kind": "skill",
    "elements": {
     "E": "+2 AC stance",
     "A": "step 5 ft free",
     "F": "thorns dmg on block",
     "W": "end 1 slow/root"
    }
   },
   {
    "id": "cls-bellfounder-04",
    "name": "Sanctuary Ring",
    "kind": "spell",
    "elements": {
     "E": "ally DR 2 aura",
     "A": "+10 ft aura radius",
     "F": "radiant burn to undead",
     "W": "AoE temp HP pulse"
    }
   },
   {
    "id": "cls-bellfounder-05",
    "name": "Sub-Bass Crag",
    "kind": "spell",
    "elements": {
     "E": "prone save",
     "A": "15 ft cone speed",
     "F": "+2d6 quake dmg",
     "W": "clear difficult terrain"
    }
   },
   {
    "id": "cls-bellfounder-06",
    "name": "Counter-Chime",
    "kind": "skill",
    "elements": {
     "E": "parry +3 AC",
     "A": "extra reaction",
     "F": "riposte thunder dmg",
     "W": "heal on parry"
    }
   },
   {
    "id": "cls-bellfounder-07",
    "name": "Censer Swing",
    "kind": "spell",
    "elements": {
     "E": "heavy cover smoke",
     "A": "dash through smoke",
     "F": "ash burn inside",
     "W": "cleanse poison in cloud"
    }
   },
   {
    "id": "cls-bellfounder-08",
    "name": "Matins Shock",
    "kind": "spell",
    "elements": {
     "E": "stun 1 turn",
     "A": "+2 initiative",
     "F": "bonus dmg vs stunned",
     "W": "refresh 1 reaction"
    }
   },
   {
    "id": "cls-bellfounder-09",
    "name": "Carillon Volley",
    "kind": "spell",
    "elements": {
     "E": "pin target speed 0",
     "A": "bounce to 2nd foe",
     "F": "+1d8 echo dmg",
     "W": "restore 1 stamina/ki"
    }
   },
   {
    "id": "cls-bellfounder-10",
    "name": "Cathedral Peal",
    "kind": "spell",
    "elements": {
     "E": "deafen + knock prone",
     "A": "30 ft instant burst",
     "F": "+3d6 siege dmg",
     "W": "party save reroll"
    }
   }
  ]
 },
 {
  "id": "cls-toll-bridge-warden",
  "name": "Toll-Bridge Warden",
  "title": "Toll-Bridge Warden (S)",
  "stat": "strength",
  "alternatives": [],
  "concept": "Area-denial grappler who enforces \"passage taxes\" by dragging foes into chokepoints.",
  "core": "",
  "abilities": [
   {
    "id": "cls-toll-bridge-warden-01",
    "name": "Chain-Gate",
    "kind": "skill",
    "elements": {
     "E": "grapple on OA",
     "A": "+10 ft chain reach",
     "F": "constriction bleed",
     "W": "pull self to foe"
    }
   },
   {
    "id": "cls-toll-bridge-warden-02",
    "name": "Tariff Slam",
    "kind": "skill",
    "elements": {
     "E": "prone + speed 0",
     "A": "leap 10 ft slam",
     "F": "+1d8 bludgeon",
     "W": "gain temp HP = Str"
    }
   },
   {
    "id": "cls-toll-bridge-warden-03",
    "name": "Pier Piling",
    "kind": "skill",
    "elements": {
     "E": "half cover behind pole",
     "A": "vault over pole",
     "F": "impale spike dmg",
     "W": "immune to forced move"
    }
   },
   {
    "id": "cls-toll-bridge-warden-04",
    "name": "Ox-Yoke Hold",
    "kind": "skill",
    "elements": {
     "E": "restrain Large foes",
     "A": "drag at full speed",
     "F": "crush dmg per turn",
     "W": "heal when foe fails escape"
    }
   },
   {
    "id": "cls-toll-bridge-warden-05",
    "name": "Moat Drag",
    "kind": "skill",
    "elements": {
     "E": "root at end of pull",
     "A": "pull 15 ft",
     "F": "friction burn",
     "W": "extinguish fire on self"
    }
   },
   {
    "id": "cls-toll-bridge-warden-06",
    "name": "Iron Ledger",
    "kind": "spell",
    "elements": {
     "E": "mark target (-2 attack)",
     "A": "sense marked 60 ft",
     "F": "+1d6 vs marked",
     "W": "siphon 5 HP on hit"
    }
   },
   {
    "id": "cls-toll-bridge-warden-07",
    "name": "Drawbridge Kick",
    "kind": "skill",
    "elements": {
     "E": "stun vs wall",
     "A": "launch 15 ft",
     "F": "+2d6 impact",
     "W": "free disengage after kick"
    }
   },
   {
    "id": "cls-toll-bridge-warden-08",
    "name": "Toll-House Grit",
    "kind": "skill",
    "elements": {
     "E": "DR 3 physical",
     "A": "no heavy armor penalty",
     "F": "retaliatory strike",
     "W": "resist exhaustion"
    }
   },
   {
    "id": "cls-toll-bridge-warden-09",
    "name": "Double Tithe",
    "kind": "skill",
    "elements": {
     "E": "disarm weapon",
     "A": "two grapple checks",
     "F": "double Str mod dmg",
     "W": "steal 1 buff/temp HP"
    }
   },
   {
    "id": "cls-toll-bridge-warden-10",
    "name": "Sovereign Span",
    "kind": "spell",
    "elements": {
     "E": "20 ft difficult terrain",
     "A": "allies ignore terrain",
     "F": "hazard dmg per tile",
     "W": "regen 3 HP/turn in zone"
    }
   }
  ]
 },
 {
  "id": "cls-kiln-breaker",
  "name": "Kiln-Breaker",
  "title": "Kiln-Breaker (S)",
  "stat": "strength",
  "alternatives": [],
  "concept": "Siege bruiser who shatters shields, fortifications, and constructs with thermal mauls.",
  "core": "",
  "abilities": [
   {
    "id": "cls-kiln-breaker-01",
    "name": "Slag Edge",
    "kind": "skill",
    "elements": {
     "E": "ignore half DR",
     "A": "faster heavy swing",
     "F": "+1d6 fire dmg",
     "W": "mend own weapon"
    }
   },
   {
    "id": "cls-kiln-breaker-02",
    "name": "Cinder Grip",
    "kind": "skill",
    "elements": {
     "E": "immune to disarm",
     "A": "quick-draw weapon",
     "F": "heat weapon aura",
     "W": "resist cold dmg"
    }
   },
   {
    "id": "cls-kiln-breaker-03",
    "name": "Draft Bellows",
    "kind": "spell",
    "elements": {
     "E": "push 5 ft",
     "A": "10 ft burst dash",
     "F": "+2d6 fire on crit",
     "W": "clear smoke/gas"
    }
   },
   {
    "id": "cls-kiln-breaker-04",
    "name": "Sintered Guard",
    "kind": "spell",
    "elements": {
     "E": "+2 AC vs ranged",
     "A": "reactive sidestep",
     "F": "melt arrows/bolts",
     "W": "fire resistance"
    }
   },
   {
    "id": "cls-kiln-breaker-05",
    "name": "Mortar Pop",
    "kind": "skill",
    "elements": {
     "E": "blind 1 turn",
     "A": "15 ft cone range",
     "F": "+1d8 shrapnel",
     "W": "remove mud/web"
    }
   },
   {
    "id": "cls-kiln-breaker-06",
    "name": "Crucible Throw",
    "kind": "skill",
    "elements": {
     "E": "knock prone",
     "A": "+20 ft throw range",
     "F": "+2d6 molten splash",
     "W": "recall weapon to hand"
    }
   },
   {
    "id": "cls-kiln-breaker-07",
    "name": "Quench Snap",
    "kind": "spell",
    "elements": {
     "E": "brittle (-2 AC)",
     "A": "reaction follow-up",
     "F": "shatter bonus dmg",
     "W": "steam cloud cover"
    }
   },
   {
    "id": "cls-kiln-breaker-08",
    "name": "Furnace Charge",
    "kind": "skill",
    "elements": {
     "E": "breach walls/doors",
     "A": "+15 ft charge speed",
     "F": "trample fire trail",
     "W": "temp HP on breach"
    }
   },
   {
    "id": "cls-kiln-breaker-09",
    "name": "Ash Blind",
    "kind": "spell",
    "elements": {
     "E": "heavy obscurement",
     "A": "no OA while moving",
     "F": "suffocating ember",
     "W": "cleanse poison"
    }
   },
   {
    "id": "cls-kiln-breaker-10",
    "name": "Meltdown Swing",
    "kind": "spell",
    "elements": {
     "E": "sunder shield/armor",
     "A": "360 cleave reach",
     "F": "+3d6 AoE fire",
     "W": "convert dmg to temp HP"
    }
   }
  ]
 },
 {
  "id": "cls-cart-wright-ravager",
  "name": "Cart-Wright Ravager",
  "title": "Cart-Wright Ravager (S)",
  "stat": "strength",
  "alternatives": [],
  "concept": "Improvised-vehicle brawler who weaponizes wheelbarrows, axles, and cargo frames.",
  "core": "",
  "abilities": [
   {
    "id": "cls-cart-wright-ravager-01",
    "name": "Spoke Club",
    "kind": "skill",
    "elements": {
     "E": "stagger (-10 ft speed)",
     "A": "light/agile swing",
     "F": "+1d6 splinter dmg",
     "W": "ignore weapon break"
    }
   },
   {
    "id": "cls-cart-wright-ravager-02",
    "name": "Axle Vault",
    "kind": "skill",
    "elements": {
     "E": "land without prone",
     "A": "+15 ft pole-jump",
     "F": "drop-kick +1d8",
     "W": "reset movement 10 ft"
    }
   },
   {
    "id": "cls-cart-wright-ravager-03",
    "name": "Wheel-Chock",
    "kind": "skill",
    "elements": {
     "E": "lock mount/cart (DC 18)",
     "A": "reaction deploy",
     "F": "trip dmg on charge",
     "W": "stabilize tipping cart"
    }
   },
   {
    "id": "cls-cart-wright-ravager-04",
    "name": "Load-Bearing",
    "kind": "skill",
    "elements": {
     "E": "+2 grapple/shove",
     "A": "no encumbered slow",
     "F": "slam dmg scales weight",
     "W": "double carry capacity"
    }
   },
   {
    "id": "cls-cart-wright-ravager-05",
    "name": "Rim Grind",
    "kind": "skill",
    "elements": {
     "E": "bleed slow",
     "A": "free overrun move",
     "F": "sparks +1d6 fire",
     "W": "oil-slick escape"
    }
   },
   {
    "id": "cls-cart-wright-ravager-06",
    "name": "Tailgate Shield",
    "kind": "skill",
    "elements": {
     "E": "+3 AC cover",
     "A": "mobile cover move",
     "F": "bash +1d6",
     "W": "shield allies behind"
    }
   },
   {
    "id": "cls-cart-wright-ravager-07",
    "name": "Draft-Harness",
    "kind": "skill",
    "elements": {
     "E": "anchor ally vs pull",
     "A": "tow ally at full speed",
     "F": "whip-crack +1d4",
     "W": "share healing with towed"
    }
   },
   {
    "id": "cls-cart-wright-ravager-08",
    "name": "Hubcap Disc",
    "kind": "skill",
    "elements": {
     "E": "daze on headshot",
     "A": "ricochet 2 targets",
     "F": "+1d8 slashing",
     "W": "return bounce to hand"
    }
   },
   {
    "id": "cls-cart-wright-ravager-09",
    "name": "Rut-Lock",
    "kind": "skill",
    "elements": {
     "E": "immune to trip/prone",
     "A": "charge straight line +15 ft",
     "F": "+2d6 ramming",
     "W": "ignore mud/rubble"
    }
   },
   {
    "id": "cls-cart-wright-ravager-10",
    "name": "Juggernaut Run",
    "kind": "skill",
    "elements": {
     "E": "knock all prone in line",
     "A": "double dash speed",
     "F": "+3d6 trample",
     "W": "heal 1d8 per foe hit"
    }
   }
  ]
 },
 {
  "id": "cls-chimney-soot-augur",
  "name": "Chimney-Soot Augur",
  "title": "Chimney-Soot Augur (P)",
  "stat": "perception",
  "alternatives": [],
  "concept": "Urban tracker who reads airflow, thermal drafts, and soot trails to hunt inside buildings.",
  "core": "",
  "abilities": [
   {
    "id": "cls-chimney-soot-augur-01",
    "name": "Flue Sense",
    "kind": "spell",
    "elements": {
     "E": "pinpoint hidden foes",
     "A": "blindsight 15 ft",
     "F": "+1d6 sneak in smoke",
     "W": "breathe smoke freely"
    }
   },
   {
    "id": "cls-chimney-soot-augur-02",
    "name": "Draft Read",
    "kind": "skill",
    "elements": {
     "E": "spot secret doors",
     "A": "+5 ft indoor speed",
     "F": "exploit weak wall",
     "W": "detect gas/traps"
    }
   },
   {
    "id": "cls-chimney-soot-augur-03",
    "name": "Soot Print",
    "kind": "skill",
    "elements": {
     "E": "track through stone",
     "A": "track at full pace",
     "F": "+1d4 hunter dmg",
     "W": "mask own scent/trail"
    }
   },
   {
    "id": "cls-chimney-soot-augur-04",
    "name": "Ember Ping",
    "kind": "spell",
    "elements": {
     "E": "see through thin walls",
     "A": "reaction warning",
     "F": "+1d6 vs warm-blooded",
     "W": "sense fever/poison"
    }
   },
   {
    "id": "cls-chimney-soot-augur-05",
    "name": "Updraft Leap",
    "kind": "skill",
    "elements": {
     "E": "cling to brick/stone",
     "A": "climb speed = walk",
     "F": "plunge attack +1d8",
     "W": "slow-fall in shafts"
    }
   },
   {
    "id": "cls-chimney-soot-augur-06",
    "name": "Ash Mask",
    "kind": "skill",
    "elements": {
     "E": "+2 Con saves",
     "A": "move unseen in haze",
     "F": "breath-weapon resist",
     "W": "immune to inhaled poison"
    }
   },
   {
    "id": "cls-chimney-soot-augur-07",
    "name": "Crevice Peek",
    "kind": "skill",
    "elements": {
     "E": "3/4 cover when peeking",
     "A": "shoot through 1-inch gap",
     "F": "+1d6 precision",
     "W": "clear blind/dust"
    }
   },
   {
    "id": "cls-chimney-soot-augur-08",
    "name": "Backdraft Shot",
    "kind": "spell",
    "elements": {
     "E": "knock target back 10 ft",
     "A": "ignore half/3-4 cover",
     "F": "ignite oil/smoke",
     "W": "curve shot around corner"
    }
   },
   {
    "id": "cls-chimney-soot-augur-09",
    "name": "Hearth Tell",
    "kind": "skill",
    "elements": {
     "E": "auto-insight vs lies",
     "A": "act first in social ambush",
     "F": "intimidate bonus",
     "W": "calm hostile NPC"
    }
   },
   {
    "id": "cls-chimney-soot-augur-10",
    "name": "Chimney Collapse",
    "kind": "spell",
    "elements": {
     "E": "bury/restrain target",
     "A": "trigger from 60 ft",
     "F": "+3d6 rubble/soot",
     "W": "safe pocket for allies"
    }
   }
  ]
 },
 {
  "id": "cls-bell-wire-surveyor",
  "name": "Bell-Wire Surveyor",
  "title": "Bell-Wire Surveyor (P)",
  "stat": "perception",
  "alternatives": [],
  "concept": "Battlefield acoustic engineer who maps tremors, bowstrings, and footsteps with trip-lines.",
  "core": "",
  "abilities": [
   {
    "id": "cls-bell-wire-surveyor-01",
    "name": "Tension Ear",
    "kind": "spell",
    "elements": {
     "E": "tremorsense 20 ft",
     "A": "reaction dodge",
     "F": "+1d4 vs moving foe",
     "W": "sense underground water"
    }
   },
   {
    "id": "cls-bell-wire-surveyor-02",
    "name": "Snare Sight",
    "kind": "skill",
    "elements": {
     "E": "auto-spot traps",
     "A": "move full speed in traps",
     "F": "detonate trap remotely",
     "W": "salvage trap parts"
    }
   },
   {
    "id": "cls-bell-wire-surveyor-03",
    "name": "Chord Ping",
    "kind": "spell",
    "elements": {
     "E": "reveal invisible",
     "A": "40 ft echo range",
     "F": "sonic +1d6",
     "W": "share outline with party"
    }
   },
   {
    "id": "cls-bell-wire-surveyor-04",
    "name": "Slack Line",
    "kind": "skill",
    "elements": {
     "E": "trip/prone wire",
     "A": "disarm as bonus action",
     "F": "snap-whip bleed",
     "W": "reuse wire instantly"
    }
   },
   {
    "id": "cls-bell-wire-surveyor-05",
    "name": "Echo Range",
    "kind": "skill",
    "elements": {
     "E": "ignore wind penalty",
     "A": "no long-range penalty",
     "F": "+1d6 sniper dmg",
     "W": "quiet footsteps"
    }
   },
   {
    "id": "cls-bell-wire-surveyor-06",
    "name": "Trip-Weave",
    "kind": "skill",
    "elements": {
     "E": "restrain on trigger",
     "A": "deploy 15 ft wire free",
     "F": "explosive cap +2d6",
     "W": "anchor ally fall"
    }
   },
   {
    "id": "cls-bell-wire-surveyor-07",
    "name": "Bow-Twang",
    "kind": "skill",
    "elements": {
     "E": "+3 AC vs projectiles",
     "A": "step 5 ft before shot",
     "F": "counter-snipe shot",
     "W": "deflect missile"
    }
   },
   {
    "id": "cls-bell-wire-surveyor-08",
    "name": "Fault Line",
    "kind": "spell",
    "elements": {
     "E": "collapse weak floor",
     "A": "spot structural flaws",
     "F": "+2d6 vs structures",
     "W": "shore up ceiling"
    }
   },
   {
    "id": "cls-bell-wire-surveyor-09",
    "name": "Harmonic Mark",
    "kind": "spell",
    "elements": {
     "E": "-2 target saves",
     "A": "allies +10 ft toward mark",
     "F": "+1d8 resonance",
     "W": "heal 1d4 on mark hit"
    }
   },
   {
    "id": "cls-bell-wire-surveyor-10",
    "name": "Dead-Zone",
    "kind": "spell",
    "elements": {
     "E": "mute enemy casters",
     "A": "20 ft mobile bubble",
     "F": "implode sonic burst",
     "W": "cleanse thunder/psychic"
    }
   }
  ]
 },
 {
  "id": "cls-reliquary-appraiser",
  "name": "Reliquary Appraiser",
  "title": "Reliquary Appraiser (P)",
  "stat": "perception",
  "alternatives": [],
  "concept": "Tactician who spots anatomical flaws, cursed seams, and counterfeit seals mid-fight.",
  "core": "",
  "abilities": [
   {
    "id": "cls-reliquary-appraiser-01",
    "name": "Hallmark Eye",
    "kind": "spell",
    "elements": {
     "E": "detect cursed items",
     "A": "inspect as free action",
     "F": "+1d6 vs constructs",
     "W": "identify magic instantly"
    }
   },
   {
    "id": "cls-reliquary-appraiser-02",
    "name": "Seam Strike",
    "kind": "skill",
    "elements": {
     "E": "ignore armor DR",
     "A": "+10 ft lunge",
     "F": "crit range 19–20",
     "W": "preserve loot intact"
    }
   },
   {
    "id": "cls-reliquary-appraiser-03",
    "name": "Ward Trace",
    "kind": "spell",
    "elements": {
     "E": "+3 save vs glyphs",
     "A": "step safely past wards",
     "F": "overload enemy rune",
     "W": "siphon rune charge"
    }
   },
   {
    "id": "cls-reliquary-appraiser-04",
    "name": "Facet Read",
    "kind": "skill",
    "elements": {
     "E": "+2 AC vs 1 foe",
     "A": "reaction counter-step",
     "F": "exploit opening +1d8",
     "W": "predict enemy next move"
    }
   },
   {
    "id": "cls-reliquary-appraiser-05",
    "name": "Tarnish Tell",
    "kind": "spell",
    "elements": {
     "E": "resist acid/rot",
     "A": "spot hidden poison fast",
     "F": "corrode enemy blade",
     "W": "neutralize poison/curse"
    }
   },
   {
    "id": "cls-reliquary-appraiser-06",
    "name": "Vault Sight",
    "kind": "spell",
    "elements": {
     "E": "see through thin barriers",
     "A": "locate hidden locks",
     "F": "shatter lock/hinge",
     "W": "bypass trap mechanism"
    }
   },
   {
    "id": "cls-reliquary-appraiser-07",
    "name": "Vein Snipe",
    "kind": "skill",
    "elements": {
     "E": "slow target by 15 ft",
     "A": "draw & fire 1 motion",
     "F": "+2d6 bleed dmg",
     "W": "self-tourniquet heal"
    }
   },
   {
    "id": "cls-reliquary-appraiser-08",
    "name": "Counterfeit Feint",
    "kind": "spell",
    "elements": {
     "E": "impose disadvantage",
     "A": "swap places with decoy",
     "F": "flash-dust blind",
     "W": "clear target lock"
    }
   },
   {
    "id": "cls-reliquary-appraiser-09",
    "name": "Appraisal Tax",
    "kind": "skill",
    "elements": {
     "E": "disarm/strip item",
     "A": "sleight of hand bonus",
     "F": "break non-magic gear",
     "W": "+25% gold/gem find"
    }
   },
   {
    "id": "cls-reliquary-appraiser-10",
    "name": "Fault Shatter",
    "kind": "spell",
    "elements": {
     "E": "stun construct/undead",
     "A": "chain to adjacent foe",
     "F": "+3d6 structural crit",
     "W": "restore 1 spent slot/item"
    }
   }
  ]
 },
 {
  "id": "cls-salt-marsh-ferryman",
  "name": "Salt-Marsh Ferryman",
  "title": "Salt-Marsh Ferryman (E)",
  "stat": "endurance",
  "alternatives": [],
  "concept": "Attrition skirmisher built for rot, hypothermia, quicksand, and prolonged sieges.",
  "core": "",
  "abilities": [
   {
    "id": "cls-salt-marsh-ferryman-01",
    "name": "Brine Skin",
    "kind": "skill",
    "elements": {
     "E": "+1 natural AC",
     "A": "slip free of grapples",
     "F": "salt-burn touch",
     "W": "resist acid & disease"
    }
   },
   {
    "id": "cls-salt-marsh-ferryman-02",
    "name": "Pole Vault",
    "kind": "skill",
    "elements": {
     "E": "ignore bog/mud",
     "A": "+15 ft pole vault",
     "F": "sweeping knock-down",
     "W": "walk on shallow water"
    }
   },
   {
    "id": "cls-salt-marsh-ferryman-03",
    "name": "Fog Lung",
    "kind": "spell",
    "elements": {
     "E": "resist suffocation",
     "A": "swim speed = walk",
     "F": "exhale scalding mist",
     "W": "hold breath 3x longer"
    }
   },
   {
    "id": "cls-salt-marsh-ferryman-04",
    "name": "Leech Purge",
    "kind": "skill",
    "elements": {
     "E": "+2 Con saves",
     "A": "bonus action cleanse",
     "F": "cauterize wound",
     "W": "end 1 poison/bleed"
    }
   },
   {
    "id": "cls-salt-marsh-ferryman-05",
    "name": "Oar Guard",
    "kind": "skill",
    "elements": {
     "E": "+2 AC parry",
     "A": "push off 10 ft free",
     "F": "splintering bash +1d6",
     "W": "deflect splash dmg"
    }
   },
   {
    "id": "cls-salt-marsh-ferryman-06",
    "name": "Tide Pace",
    "kind": "skill",
    "elements": {
     "E": "immune to forced march",
     "A": "+10 ft travel/combat",
     "F": "relentless strike",
     "W": "ignore 1 exhaustion"
    }
   },
   {
    "id": "cls-salt-marsh-ferryman-07",
    "name": "Mire Anchor",
    "kind": "skill",
    "elements": {
     "E": "immune to push/pull",
     "A": "root self as reaction",
     "F": "ground-slam +1d6",
     "W": "stabilize sinking ally"
    }
   },
   {
    "id": "cls-salt-marsh-ferryman-08",
    "name": "Lantern Buoy",
    "kind": "spell",
    "elements": {
     "E": "dispel magical dark",
     "A": "beacon teleport 15 ft",
     "F": "oil-flare +1d6 fire",
     "W": "float & warm party"
    }
   },
   {
    "id": "cls-salt-marsh-ferryman-09",
    "name": "Silt Shield",
    "kind": "spell",
    "elements": {
     "E": "harden mud armor",
     "A": "sink/hide in marsh",
     "F": "suffocating mudball",
     "W": "gain 2d6 temp HP in water"
    }
   },
   {
    "id": "cls-salt-marsh-ferryman-10",
    "name": "Undertow Pull",
    "kind": "spell",
    "elements": {
     "E": "drown/silence 1 turn",
     "A": "drag 15 ft toward self",
     "F": "crushing pressure +2d6",
     "W": "heal half dmg dealt"
    }
   }
  ]
 },
 {
  "id": "cls-plague-bell-sexton",
  "name": "Plague-Bell Sexton",
  "title": "Plague-Bell Sexton (E)",
  "stat": "endurance",
  "alternatives": [],
  "concept": "Gravedigger-medic who converts necrotic strain and exhaustion into stamina.",
  "core": "",
  "abilities": [
   {
    "id": "cls-plague-bell-sexton-01",
    "name": "Grave-Grit",
    "kind": "skill",
    "elements": {
     "E": "+2 death saves",
     "A": "stand from prone 5 ft",
     "F": "+1d6 vs undead",
     "W": "resist necrotic dmg"
    }
   },
   {
    "id": "cls-plague-bell-sexton-02",
    "name": "Spade Brace",
    "kind": "skill",
    "elements": {
     "E": "dig half-cover trench",
     "A": "quick-dig escape",
     "F": "decapitating cleave",
     "W": "bury/purify corpse"
    }
   },
   {
    "id": "cls-plague-bell-sexton-03",
    "name": "Lime Dust",
    "kind": "spell",
    "elements": {
     "E": "blind target 1 turn",
     "A": "15 ft toss cone",
     "F": "caustic burn +1d6",
     "W": "sterilize disease"
    }
   },
   {
    "id": "cls-plague-bell-sexton-04",
    "name": "Last Rites",
    "kind": "spell",
    "elements": {
     "E": "ward ally vs death",
     "A": "dash to dying ally",
     "F": "banish undead turn",
     "W": "stabilize + heal 1d8"
    }
   },
   {
    "id": "cls-plague-bell-sexton-05",
    "name": "Rot Toll",
    "kind": "spell",
    "elements": {
     "E": "weaken enemy Str",
     "A": "curse jumps on kill",
     "F": "+1d8 necrotic",
     "W": "drain HP to self"
    }
   },
   {
    "id": "cls-plague-bell-sexton-06",
    "name": "Coffin Lift",
    "kind": "skill",
    "elements": {
     "E": "+2 AC carrying ally",
     "A": "carry ally full speed",
     "F": "battering ram +2d6",
     "W": "protect ally from AoE"
    }
   },
   {
    "id": "cls-plague-bell-sexton-07",
    "name": "Sexton's Pace",
    "kind": "skill",
    "elements": {
     "E": "no slow from heavy load",
     "A": "+5 ft base speed",
     "F": "steady swing bonus",
     "W": "sleep in armor safely"
    }
   },
   {
    "id": "cls-plague-bell-sexton-08",
    "name": "Toll Resilience",
    "kind": "skill",
    "elements": {
     "E": "prof in Con/Wis saves",
     "A": "shake off stun fast",
     "F": "backlash dmg on fail",
     "W": "reroll 1 failed save/SR"
    }
   },
   {
    "id": "cls-plague-bell-sexton-09",
    "name": "Ash Vow",
    "kind": "spell",
    "elements": {
     "E": "immune to fear/charm",
     "A": "ignore difficult ash",
     "F": "searing radiance +1d6",
     "W": "cleanse curse on touch"
    }
   },
   {
    "id": "cls-plague-bell-sexton-10",
    "name": "Charnel Surge",
    "kind": "spell",
    "elements": {
     "E": "+2 AC for 1 min",
     "A": "bonus move on kill",
     "F": "corpse-pyre blast",
     "W": "heal 2d8 on kill"
    }
   }
  ]
 },
 {
  "id": "cls-iron-lung-diver",
  "name": "Iron-Lung Diver",
  "title": "Iron-Lung Diver (E)",
  "stat": "endurance",
  "alternatives": [],
  "concept": "Pressure-suited grappler who thrives under crushing blows, grapples, and low-oxygen zones.",
  "core": "",
  "abilities": [
   {
    "id": "cls-iron-lung-diver-01",
    "name": "Baro-Seal",
    "kind": "skill",
    "elements": {
     "E": "DR 3 bludgeoning",
     "A": "ignore water drag",
     "F": "pressurized punch",
     "W": "immune to vacuum/gas"
    }
   },
   {
    "id": "cls-iron-lung-diver-02",
    "name": "Valve Vent",
    "kind": "spell",
    "elements": {
     "E": "push foes back 10 ft",
     "A": "jet-dash 15 ft",
     "F": "scalding steam +1d8",
     "W": "clear blind/acid"
    }
   },
   {
    "id": "cls-iron-lung-diver-03",
    "name": "Lead Sole",
    "kind": "skill",
    "elements": {
     "E": "immovable stance",
     "A": "walk underwater full",
     "F": "stomp quake +1d6",
     "W": "resist whirlpool/wind"
    }
   },
   {
    "id": "cls-iron-lung-diver-04",
    "name": "Tank Reserve",
    "kind": "skill",
    "elements": {
     "E": "survive 0 HP once",
     "A": "sprint without fatigue",
     "F": "overpressure blast",
     "W": "+10 min air/stamina"
    }
   },
   {
    "id": "cls-iron-lung-diver-05",
    "name": "Decompress",
    "kind": "spell",
    "elements": {
     "E": "break any grapple",
     "A": "free 10 ft spring",
     "F": "shockwave +1d6",
     "W": "end stunned/paralyzed"
    }
   },
   {
    "id": "cls-iron-lung-diver-06",
    "name": "Hull Knock",
    "kind": "spell",
    "elements": {
     "E": "rattle enemy focus",
     "A": "100 ft signal range",
     "F": "sonic shatter +1d8",
     "W": "locate allies through walls"
    }
   },
   {
    "id": "cls-iron-lung-diver-07",
    "name": "Gasket Patch",
    "kind": "skill",
    "elements": {
     "E": "+2 AC until hit",
     "A": "patch as bonus action",
     "F": "weld/seal door shut",
     "W": "stop bleed + heal 1d6"
    }
   },
   {
    "id": "cls-iron-lung-diver-08",
    "name": "Depth Vision",
    "kind": "spell",
    "elements": {
     "E": "spot hidden threats",
     "A": "darkvision 60 ft",
     "F": "+1d6 vs blinded",
     "W": "see clearly in murk"
    }
   },
   {
    "id": "cls-iron-lung-diver-09",
    "name": "Crush Grip",
    "kind": "skill",
    "elements": {
     "E": "restrain grappled foe",
     "A": "grapple as bonus action",
     "F": "+2d6 squeeze dmg",
     "W": "drain enemy stamina"
    }
   },
   {
    "id": "cls-iron-lung-diver-10",
    "name": "Surface Surge",
    "kind": "spell",
    "elements": {
     "E": "temp HP = Con x2",
     "A": "leap 20 ft upward",
     "F": "burst strike +2d6",
     "W": "heal 2d8 + clear fatigue"
    }
   }
  ]
 },
 {
  "id": "cls-town-crier-herald",
  "name": "Town-Crier Herald",
  "title": "Town-Crier Herald (C)",
  "stat": "charisma",
  "alternatives": [],
  "concept": "Battlefield commander who weaponizes public decrees, proclamations, and crowd morale.",
  "core": "",
  "abilities": [
   {
    "id": "cls-town-crier-herald-01",
    "name": "Oyez!",
    "kind": "skill",
    "elements": {
     "E": "party immune to surprise",
     "A": "+4 party initiative",
     "F": "+1d4 1st-round dmg",
     "W": "clear fear at start"
    }
   },
   {
    "id": "cls-town-crier-herald-02",
    "name": "Writ of Truce",
    "kind": "spell",
    "elements": {
     "E": "enemies -2 attack R1",
     "A": "move freely R1",
     "F": "punish truce-breakers",
     "W": "pause combat 1 turn"
    }
   },
   {
    "id": "cls-town-crier-herald-03",
    "name": "Bounty Call",
    "kind": "skill",
    "elements": {
     "E": "target -2 AC",
     "A": "allies +10 ft vs target",
     "F": "+1d6 party dmg vs mark",
     "W": "reward temp HP on kill"
    }
   },
   {
    "id": "cls-town-crier-herald-04",
    "name": "Brass Horn",
    "kind": "skill",
    "elements": {
     "E": "break charm/sleep",
     "A": "60 ft cone reach",
     "F": "thunder +1d8",
     "W": "grant 1d8+Cha temp HP"
    }
   },
   {
    "id": "cls-town-crier-herald-05",
    "name": "Edict of Halt",
    "kind": "spell",
    "elements": {
     "E": "speed 0 (Wis save)",
     "A": "reaction cast",
     "F": "psychic burn if moved",
     "W": "cancel enemy dash"
    }
   },
   {
    "id": "cls-town-crier-herald-06",
    "name": "Crowd Swell",
    "kind": "skill",
    "elements": {
     "E": "+1 AC per nearby ally",
     "A": "swap ally positions",
     "F": "+2 attack rolls",
     "W": "share healing across 3"
    }
   },
   {
    "id": "cls-town-crier-herald-07",
    "name": "Slander Cut",
    "kind": "spell",
    "elements": {
     "E": "disadvantage on attacks",
     "A": "taunt pulls aggro",
     "F": "+2d6 psychic",
     "W": "steal enemy inspiration"
    }
   },
   {
    "id": "cls-town-crier-herald-08",
    "name": "Curfew Bell",
    "kind": "spell",
    "elements": {
     "E": "slow/drowsy debuff",
     "A": "end enemy bonus action",
     "F": "radiant toll +1d6",
     "W": "put low-HP foe to sleep"
    }
   },
   {
    "id": "cls-town-crier-herald-09",
    "name": "Royal Seal",
    "kind": "spell",
    "elements": {
     "E": "command guard/NPC",
     "A": "instant authority check",
     "F": "rally militia dmg",
     "W": "secure safe passage"
    }
   },
   {
    "id": "cls-town-crier-herald-10",
    "name": "Grand Decree",
    "kind": "spell",
    "elements": {
     "E": "party +2 all saves",
     "A": "extra action/move burst",
     "F": "+2d6 weapon buff",
     "W": "mass revive/heal 2d8"
    }
   }
  ]
 },
 {
  "id": "cls-debt-collector-cantor",
  "name": "Debt-Collector Cantor",
  "title": "Debt-Collector Cantor (C)",
  "stat": "charisma",
  "alternatives": [],
  "concept": "Chanting bond-broker who turns promises, favors, and overdue debts into combat penalties.",
  "core": "",
  "abilities": [
   {
    "id": "cls-debt-collector-cantor-01",
    "name": "IoU Mark",
    "kind": "spell",
    "elements": {
     "E": "prevent target teleport",
     "A": "track target 1 mile",
     "F": "+1d4 necrotic mark",
     "W": "sense target HP/status"
    }
   },
   {
    "id": "cls-debt-collector-cantor-02",
    "name": "Compound Interest",
    "kind": "spell",
    "elements": {
     "E": "-1 save per round",
     "A": "trigger at start of turn",
     "F": "+1d6 stacking dmg",
     "W": "convert stacks to heal"
    }
   },
   {
    "id": "cls-debt-collector-cantor-03",
    "name": "Collateral",
    "kind": "spell",
    "elements": {
     "E": "lock item in hand",
     "A": "snatch item 15 ft",
     "F": "burn item/shield",
     "W": "hold item as ward"
    }
   },
   {
    "id": "cls-debt-collector-cantor-04",
    "name": "Grace Period",
    "kind": "spell",
    "elements": {
     "E": "halve incoming hit",
     "A": "reaction step back",
     "F": "reflect delayed dmg",
     "W": "delay damage 1 round"
    }
   },
   {
    "id": "cls-debt-collector-cantor-05",
    "name": "Default",
    "kind": "spell",
    "elements": {
     "E": "stun 1 turn on fail",
     "A": "trigger on missed attack",
     "F": "+2d6 psychic shock",
     "W": "strip 1 enemy buff"
    }
   },
   {
    "id": "cls-debt-collector-cantor-06",
    "name": "Garnish",
    "kind": "spell",
    "elements": {
     "E": "reduce enemy healing",
     "A": "siphon from 30 ft",
     "F": "wither touch +1d6",
     "W": "steal enemy temp HP"
    }
   },
   {
    "id": "cls-debt-collector-cantor-07",
    "name": "Usury Verse",
    "kind": "spell",
    "elements": {
     "E": "silence verbal spells",
     "A": "chant while moving",
     "F": "+1d8 psychic chip",
     "W": "regain 1 class point"
    }
   },
   {
    "id": "cls-debt-collector-cantor-08",
    "name": "Foreclose",
    "kind": "spell",
    "elements": {
     "E": "shackle/banish 1 turn",
     "A": "teleport next to debtor",
     "F": "+3d6 execution dmg",
     "W": "heal full on debtor kill"
    }
   },
   {
    "id": "cls-debt-collector-cantor-09",
    "name": "Ledger Oath",
    "kind": "spell",
    "elements": {
     "E": "zone of truth 15 ft",
     "A": "read intent fast",
     "F": "burn liars +1d8",
     "W": "bind voluntary pact"
    }
   },
   {
    "id": "cls-debt-collector-cantor-10",
    "name": "Bankruptcy",
    "kind": "spell",
    "elements": {
     "E": "AoE weapon/spell jam",
     "A": "20 ft instant wave",
     "F": "+2d6 mass psychic",
     "W": "redistribute HP to party"
    }
   }
  ]
 },
 {
  "id": "cls-funeral-mourner",
  "name": "Funeral-Mourner",
  "title": "Funeral-Mourner (C)",
  "stat": "charisma",
  "alternatives": [],
  "concept": "Professional keener whose wails manipulate grief, guilt, and morale across both sides.",
  "core": "",
  "abilities": [
   {
    "id": "cls-funeral-mourner-01",
    "name": "Keening Note",
    "kind": "spell",
    "elements": {
     "E": "-2 enemy Wis saves",
     "A": "30 ft piercing wail",
     "F": "+1d6 sonic/psychic",
     "W": "break concentration"
    }
   },
   {
    "id": "cls-funeral-mourner-02",
    "name": "Veil of Grief",
    "kind": "spell",
    "elements": {
     "E": "+2 AC concealment",
     "A": "pass through enemies",
     "F": "chill touch aura",
     "W": "immune to opportunity hits"
    }
   },
   {
    "id": "cls-funeral-mourner-03",
    "name": "Shared Sorrow",
    "kind": "spell",
    "elements": {
     "E": "split damage 50/50",
     "A": "link 2 targets 30 ft",
     "F": "echo dmg to enemy",
     "W": "heal both on save"
    }
   },
   {
    "id": "cls-funeral-mourner-04",
    "name": "Dirge Step",
    "kind": "spell",
    "elements": {
     "E": "enemy speed halved",
     "A": "+10 ft disengage move",
     "F": "necrotic trail +1d4",
     "W": "cleanse slow/root"
    }
   },
   {
    "id": "cls-funeral-mourner-05",
    "name": "Eulogy",
    "kind": "spell",
    "elements": {
     "E": "+3 death save aura",
     "A": "reaction stabilize",
     "F": "smite killer +2d6",
     "W": "revive at 1d8+Cha HP"
    }
   },
   {
    "id": "cls-funeral-mourner-06",
    "name": "Guilt Trip",
    "kind": "spell",
    "elements": {
     "E": "enemy loses reaction",
     "A": "trigger when ally hit",
     "F": "psychic backlash +1d8",
     "W": "redirect attack"
    }
   },
   {
    "id": "cls-funeral-mourner-07",
    "name": "Black Ribbon",
    "kind": "spell",
    "elements": {
     "E": "+2 AC ward on ally",
     "A": "attach from 30 ft",
     "F": "thorn dmg to attacker",
     "W": "absorb 10 dmg"
    }
   },
   {
    "id": "cls-funeral-mourner-08",
    "name": "Hollow Chorus",
    "kind": "spell",
    "elements": {
     "E": "frighten in 15 ft cone",
     "A": "move while channeling",
     "F": "+2d6 necrotic wail",
     "W": "temp HP per frightened"
    }
   },
   {
    "id": "cls-funeral-mourner-09",
    "name": "Last Word",
    "kind": "spell",
    "elements": {
     "E": "defy 0 HP for 1 turn",
     "A": "immediate free attack",
     "F": "+3d6 final strike",
     "W": "heal 2d6 if strike kills"
    }
   },
   {
    "id": "cls-funeral-mourner-10",
    "name": "Requiem",
    "kind": "spell",
    "elements": {
     "E": "AoE stun/weep 1 turn",
     "A": "30 ft sphere",
     "F": "+2d6 mass necrotic",
     "W": "mass cleanse + heal 2d6"
    }
   }
  ]
 },
 {
  "id": "cls-cartographer-of-ruin",
  "name": "Cartographer of Ruin",
  "title": "Cartographer of Ruin (I)",
  "stat": "intelligence",
  "alternatives": [],
  "concept": "Tactical surveyor who drafts live hazard grids, choke points, and collapse vectors.",
  "core": "",
  "abilities": [
   {
    "id": "cls-cartographer-of-ruin-01",
    "name": "Grid Lock",
    "kind": "spell",
    "elements": {
     "E": "pin foe in square",
     "A": "allies flank from 10 ft",
     "F": "+1d6 coordinated hit",
     "W": "swap two allies 10 ft"
    }
   },
   {
    "id": "cls-cartographer-of-ruin-02",
    "name": "Slope Calc",
    "kind": "spell",
    "elements": {
     "E": "knock foe downslope",
     "A": "ignore elevation cost",
     "F": "+1d8 high-ground dmg",
     "W": "safe slide descent"
    }
   },
   {
    "id": "cls-cartographer-of-ruin-03",
    "name": "Fault Draft",
    "kind": "spell",
    "elements": {
     "E": "create 10 ft pit/crack",
     "A": "instant bonus action",
     "F": "+1d6 jagged stone",
     "W": "drain water/hazard"
    }
   },
   {
    "id": "cls-cartographer-of-ruin-04",
    "name": "Sightline Map",
    "kind": "spell",
    "elements": {
     "E": "deny enemy cover",
     "A": "share vision 60 ft",
     "F": "+1d4 ranged accuracy",
     "W": "clear fog/illusion"
    }
   },
   {
    "id": "cls-cartographer-of-ruin-05",
    "name": "Rangefinder",
    "kind": "spell",
    "elements": {
     "E": "ignore 3/4 cover",
     "A": "+30 ft ally range",
     "F": "+1d8 artillery shot",
     "W": "mark exact weak spot"
    }
   },
   {
    "id": "cls-cartographer-of-ruin-06",
    "name": "Choke Pin",
    "kind": "spell",
    "elements": {
     "E": "sentinel stop in zone",
     "A": "widen zone +5 ft",
     "F": "spike trap +1d6",
     "W": "slow enemies only"
    }
   },
   {
    "id": "cls-cartographer-of-ruin-07",
    "name": "Wind Rose",
    "kind": "spell",
    "elements": {
     "E": "+3 AC vs ranged",
     "A": "+10 ft tailwind move",
     "F": "fan flames +1d6",
     "W": "disperse gas clouds"
    }
   },
   {
    "id": "cls-cartographer-of-ruin-08",
    "name": "Ruined Pillar",
    "kind": "spell",
    "elements": {
     "E": "raise stone cover",
     "A": "deploy within 30 ft",
     "F": "topple pillar +2d6",
     "W": "block line of sight"
    }
   },
   {
    "id": "cls-cartographer-of-ruin-09",
    "name": "Survey Mark",
    "kind": "spell",
    "elements": {
     "E": "+2 AC vs marked foe",
     "A": "reaction dodge mark",
     "F": "+1d6 exploit flaw",
     "W": "reveal target stats"
    }
   },
   {
    "id": "cls-cartographer-of-ruin-10",
    "name": "Collapse Plan",
    "kind": "spell",
    "elements": {
     "E": "bury/restrain 15 ft AoE",
     "A": "trigger on ally signal",
     "F": "+3d6 falling debris",
     "W": "shield allies in zone"
    }
   }
  ]
 },
 {
  "id": "cls-cipher-weaver",
  "name": "Cipher-Weaver",
  "title": "Cipher-Weaver (I)",
  "stat": "intelligence",
  "alternatives": [],
  "concept": "Combat cryptographer who encodes attacks, buffs, and commands so foes can't read or counter them.",
  "core": "",
  "abilities": [
   {
    "id": "cls-cipher-weaver-01",
    "name": "One-Time Pad",
    "kind": "spell",
    "elements": {
     "E": "immune to Counterspell",
     "A": "cast as bonus action",
     "F": "feedback dmg on dispel",
     "W": "refund slot if blocked"
    }
   },
   {
    "id": "cls-cipher-weaver-02",
    "name": "Substitution",
    "kind": "spell",
    "elements": {
     "E": "bypass resistance",
     "A": "swap element mid-cast",
     "F": "+1d6 volatile shift",
     "W": "adapt own resistance"
    }
   },
   {
    "id": "cls-cipher-weaver-03",
    "name": "Dead Drop",
    "kind": "spell",
    "elements": {
     "E": "hidden glyph trap",
     "A": "trigger remotely",
     "F": "+2d6 delayed blast",
     "W": "store healing glyph"
    }
   },
   {
    "id": "cls-cipher-weaver-04",
    "name": "Checksum",
    "kind": "spell",
    "elements": {
     "E": "stabilize wild magic",
     "A": "reaction reroll",
     "F": "maximize 1 dmg die",
     "W": "reroll any 1s"
    }
   },
   {
    "id": "cls-cipher-weaver-05",
    "name": "Noise Floor",
    "kind": "spell",
    "elements": {
     "E": "block scry/telepathy",
     "A": "20 ft scramble aura",
     "F": "psychic static +1d6",
     "W": "hide party tracks"
    }
   },
   {
    "id": "cls-cipher-weaver-06",
    "name": "Key-Split",
    "kind": "spell",
    "elements": {
     "E": "target 2 saves",
     "A": "split spell to 2 foes",
     "F": "+1d4 per target",
     "W": "share buff with ally"
    }
   },
   {
    "id": "cls-cipher-weaver-07",
    "name": "Brute Force",
    "kind": "spell",
    "elements": {
     "E": "shatter magical wall",
     "A": "fast dispel check",
     "F": "+2d6 arcane rupture",
     "W": "absorb dispelled magic"
    }
   },
   {
    "id": "cls-cipher-weaver-08",
    "name": "Hand-Sign",
    "kind": "spell",
    "elements": {
     "E": "cast while bound/gagged",
     "A": "silent + subtle cast",
     "F": "+1d6 sneak spell",
     "W": "immune to silence"
    }
   },
   {
    "id": "cls-cipher-weaver-09",
    "name": "Parity Bit",
    "kind": "spell",
    "elements": {
     "E": "+2 AC on even rolls",
     "A": "+5 ft speed on odd",
     "F": "+1d8 on matching dice",
     "W": "heal 1d6 on odd roll"
    }
   },
   {
    "id": "cls-cipher-weaver-10",
    "name": "Zero-Day",
    "kind": "spell",
    "elements": {
     "E": "ignore all magic resist",
     "A": "act before enemy turn",
     "F": "auto-crit spell attack",
     "W": "reset 1 spell slot"
    }
   }
  ]
 },
 {
  "id": "cls-clockwork-taxidermist",
  "name": "Clockwork Taxidermist",
  "title": "Clockwork Taxidermist (I)",
  "stat": "intelligence",
  "alternatives": [],
  "concept": "Artisan who mounts articulated beasts and constructs with spring-loaded organs.",
  "core": "",
  "abilities": [
   {
    "id": "cls-clockwork-taxidermist-01",
    "name": "Mainspring",
    "kind": "skill",
    "elements": {
     "E": "mount resists prone",
     "A": "+15 ft mount dash",
     "F": "trampling charge +1d6",
     "W": "wind-up stamina heal"
    }
   },
   {
    "id": "cls-clockwork-taxidermist-02",
    "name": "Glass Eye",
    "kind": "spell",
    "elements": {
     "E": "immune to blind",
     "A": "60 ft darkvision relay",
     "F": "laser-glint +1d4",
     "W": "see invisibility 15 ft"
    }
   },
   {
    "id": "cls-clockwork-taxidermist-03",
    "name": "Jaw Latch",
    "kind": "spell",
    "elements": {
     "E": "grapple on bite",
     "A": "reaction snap bite",
     "F": "+1d8 crushing bite",
     "W": "lock jaw without action"
    }
   },
   {
    "id": "cls-clockwork-taxidermist-04",
    "name": "Bellows Lung",
    "kind": "spell",
    "elements": {
     "E": "push foes 10 ft",
     "A": "15 ft cone exhale",
     "F": "fire/acid spray +1d6",
     "W": "clear poison gas"
    }
   },
   {
    "id": "cls-clockwork-taxidermist-05",
    "name": "Brass Rib",
    "kind": "skill",
    "elements": {
     "E": "+2 mount AC",
     "A": "no armor speed loss",
     "F": "spiked ribs +1d4",
     "W": "DR 2 all physical"
    }
   },
   {
    "id": "cls-clockwork-taxidermist-06",
    "name": "Winding Key",
    "kind": "spell",
    "elements": {
     "E": "stabilize construct",
     "A": "bonus action wind",
     "F": "overdrive +1 attack",
     "W": "repair 2d6 HP"
    }
   },
   {
    "id": "cls-clockwork-taxidermist-07",
    "name": "Claw Rack",
    "kind": "spell",
    "elements": {
     "E": "pin target speed 0",
     "A": "+10 ft pounce",
     "F": "+1d6 bleed claws",
     "W": "climb walls easily"
    }
   },
   {
    "id": "cls-clockwork-taxidermist-08",
    "name": "Pivot Neck",
    "kind": "spell",
    "elements": {
     "E": "immune to flanking",
     "A": "360 opportunity reach",
     "F": "whip-tail +1d6",
     "W": "guard adjacent ally"
    }
   },
   {
    "id": "cls-clockwork-taxidermist-09",
    "name": "Escapement",
    "kind": "spell",
    "elements": {
     "E": "+2 Dex saves",
     "A": "extra reaction/turn",
     "F": "counter-gear +1d8",
     "W": "slip out of restraints"
    }
   },
   {
    "id": "cls-clockwork-taxidermist-10",
    "name": "Overwind",
    "kind": "spell",
    "elements": {
     "E": "stun all in 15 ft",
     "A": "instant detonation/leap",
     "F": "+3d6 shrapnel blast",
     "W": "eject core safely"
    }
   }
  ]
 },
 {
  "id": "cls-rooftop-laundry-runner",
  "name": "Rooftop Laundry-Runner",
  "title": "Rooftop Laundry-Runner (A)",
  "stat": "agility",
  "alternatives": [],
  "concept": "Parkour courier who uses clotheslines, awnings, and wet sheets for velocity and misdirection.",
  "core": "",
  "abilities": [
   {
    "id": "cls-rooftop-laundry-runner-01",
    "name": "Line Zip",
    "kind": "skill",
    "elements": {
     "E": "steady balance (no fall)",
     "A": "double speed on ropes",
     "F": "drop-kick +1d6",
     "W": "carry ally on zip"
    }
   },
   {
    "id": "cls-rooftop-laundry-runner-02",
    "name": "Sheet Whip",
    "kind": "spell",
    "elements": {
     "E": "blind target 1 turn",
     "A": "10 ft whip reach",
     "F": "snap-lash +1d6",
     "W": "disarm weapon"
    }
   },
   {
    "id": "cls-rooftop-laundry-runner-03",
    "name": "Eave Drop",
    "kind": "skill",
    "elements": {
     "E": "negate 30 ft fall dmg",
     "A": "bounce 10 ft on land",
     "F": "plunge strike +1d8",
     "W": "silent landing"
    }
   },
   {
    "id": "cls-rooftop-laundry-runner-04",
    "name": "Clothespin",
    "kind": "skill",
    "elements": {
     "E": "pin cloak (speed 0)",
     "A": "quick-throw 20 ft",
     "F": "nerve-pin +1d4",
     "W": "jam enemy quiver/pouch"
    }
   },
   {
    "id": "cls-rooftop-laundry-runner-05",
    "name": "Awn-Bounce",
    "kind": "skill",
    "elements": {
     "E": "+2 AC mid-air",
     "A": "double jump 15 ft",
     "F": "aerial slash +1d6",
     "W": "clear ground hazards"
    }
   },
   {
    "id": "cls-rooftop-laundry-runner-06",
    "name": "Soapy Slip",
    "kind": "skill",
    "elements": {
     "E": "auto-escape grapple",
     "A": "slide 10 ft free",
     "F": "trip enemy prone",
     "W": "cleanse oil/web/acid"
    }
   },
   {
    "id": "cls-rooftop-laundry-runner-07",
    "name": "Basket Toss",
    "kind": "spell",
    "elements": {
     "E": "portable half-cover",
     "A": "throw 20 ft bonus",
     "F": "heavy slam +1d6",
     "W": "catch falling item/ally"
    }
   },
   {
    "id": "cls-rooftop-laundry-runner-08",
    "name": "Gutter Run",
    "kind": "spell",
    "elements": {
     "E": "wall-run across gaps",
     "A": "dash without OAs",
     "F": "hit-and-run +1d4",
     "W": "ignore roof slickness"
    }
   },
   {
    "id": "cls-rooftop-laundry-runner-09",
    "name": "Dry-Snap",
    "kind": "skill",
    "elements": {
     "E": "deafen/daze 1 turn",
     "A": "reaction interrupt",
     "F": "sonic crack +1d8",
     "W": "clear smoke/fog"
    }
   },
   {
    "id": "cls-rooftop-laundry-runner-10",
    "name": "Skyline Dash",
    "kind": "spell",
    "elements": {
     "E": "immune to slow/root",
     "A": "triple move speed",
     "F": "blur strike +2d6",
     "W": "reset dodge/evasion"
    }
   }
  ]
 },
 {
  "id": "cls-lantern-snuffer",
  "name": "Lantern-Snuffer",
  "title": "Lantern-Snuffer (A)",
  "stat": "agility",
  "alternatives": [],
  "concept": "Precision duelist who darts between light pools, extinguishing torches to blind and flank.",
  "core": "",
  "abilities": [
   {
    "id": "cls-lantern-snuffer-01",
    "name": "Snuff Bolt",
    "kind": "spell",
    "elements": {
     "E": "blind in 10 ft dark",
     "A": "extinguish 40 ft",
     "F": "ember-burn +1d4",
     "W": "douse magical flame"
    }
   },
   {
    "id": "cls-lantern-snuffer-02",
    "name": "Umbra Step",
    "kind": "spell",
    "elements": {
     "E": "+2 AC after step",
     "A": "teleport 20 ft dim",
     "F": "backstab +1d6",
     "W": "drop aggro/mark"
    }
   },
   {
    "id": "cls-lantern-snuffer-03",
    "name": "Wick Cut",
    "kind": "skill",
    "elements": {
     "E": "disarm held light",
     "A": "free follow-up step",
     "F": "severed wick +1d6",
     "W": "steal lantern/torch"
    }
   },
   {
    "id": "cls-lantern-snuffer-04",
    "name": "Cowl Fade",
    "kind": "spell",
    "elements": {
     "E": "hide in dim light",
     "A": "hide as bonus action",
     "F": "ambush crit +1d8",
     "W": "immune to darkvision"
    }
   },
   {
    "id": "cls-lantern-snuffer-05",
    "name": "Flash-Glare",
    "kind": "spell",
    "elements": {
     "E": "blind 1 turn (Con)",
     "A": "trigger on relight",
     "F": "searing flash +1d6",
     "W": "clear own blindness"
    }
   },
   {
    "id": "cls-lantern-snuffer-06",
    "name": "Shadow Feint",
    "kind": "spell",
    "elements": {
     "E": "impose disadvantage",
     "A": "swap side of foe",
     "F": "+1d8 shadow strike",
     "W": "gain temp HP in dark"
    }
   },
   {
    "id": "cls-lantern-snuffer-07",
    "name": "Draft Kill",
    "kind": "spell",
    "elements": {
     "E": "silence target 1 turn",
     "A": "silent movement",
     "F": "throat-cut +2d6",
     "W": "extinguish fire on ally"
    }
   },
   {
    "id": "cls-lantern-snuffer-08",
    "name": "Candle-Vault",
    "kind": "skill",
    "elements": {
     "E": "evade AoE dex saves",
     "A": "vault over foe 10 ft",
     "F": "heel-kick +1d6",
     "W": "avoid opportunity hits"
    }
   },
   {
    "id": "cls-lantern-snuffer-09",
    "name": "Pitch Toss",
    "kind": "spell",
    "elements": {
     "E": "10 ft slick slow zone",
     "A": "throw 20 ft bonus",
     "F": "ignite for +2d6 fire",
     "W": "coat blade in oil"
    }
   },
   {
    "id": "cls-lantern-snuffer-10",
    "name": "Blackout",
    "kind": "spell",
    "elements": {
     "E": "20 ft magical dark",
     "A": "move freely inside",
     "F": "+2d6 to all dark hits",
     "W": "heal 1d8 when hidden"
    }
   }
  ]
 },
 {
  "id": "cls-coin-flip-arbiter",
  "name": "Coin-Flip Arbiter",
  "title": "Coin-Flip Arbiter (L)",
  "stat": "luck",
  "alternatives": [],
  "concept": "Probability duelist whose abilities invert hits, crits, and saves on double-sided flips.",
  "core": "",
  "abilities": [
   {
    "id": "cls-coin-flip-arbiter-01",
    "name": "Heads/Tails",
    "kind": "spell",
    "elements": {
     "E": "turn enemy crit to hit",
     "A": "reaction flip",
     "F": "turn own miss to hit",
     "W": "turn failed save to pass"
    }
   },
   {
    "id": "cls-coin-flip-arbiter-02",
    "name": "Edge Balance",
    "kind": "skill",
    "elements": {
     "E": "ties favor you",
     "A": "act on tied initiative",
     "F": "+1d6 on exact AC hit",
     "W": "take 0 dmg on save tie"
    }
   },
   {
    "id": "cls-coin-flip-arbiter-03",
    "name": "Double-Down",
    "kind": "spell",
    "elements": {
     "E": "halve dmg on tails",
     "A": "free extra attack",
     "F": "2x dmg on heads",
     "W": "2x healing on heads"
    }
   },
   {
    "id": "cls-coin-flip-arbiter-04",
    "name": "Loaded Rim",
    "kind": "spell",
    "elements": {
     "E": "+2 to next save",
     "A": "force reroll 1/SR",
     "F": "force max die 1/SR",
     "W": "regain flip token"
    }
   },
   {
    "id": "cls-coin-flip-arbiter-05",
    "name": "Pity Flip",
    "kind": "spell",
    "elements": {
     "E": "+1 AC per miss",
     "A": "+5 ft speed per miss",
     "F": "+1d6 stacking dmg",
     "W": "heal 1d4 after 2 misses"
    }
   },
   {
    "id": "cls-coin-flip-arbiter-06",
    "name": "Mirror Toss",
    "kind": "spell",
    "elements": {
     "E": "bounce projectile",
     "A": "reaction deflect",
     "F": "reflect spell dmg",
     "W": "copy enemy buff"
    }
   },
   {
    "id": "cls-coin-flip-arbiter-07",
    "name": "House Edge",
    "kind": "spell",
    "elements": {
     "E": "+1 all save DCs",
     "A": "+1 initiative",
     "F": "+1 attack/dmg",
     "W": "+1 healing dice"
    }
   },
   {
    "id": "cls-coin-flip-arbiter-08",
    "name": "Call It",
    "kind": "spell",
    "elements": {
     "E": "negate enemy crit",
     "A": "instant interrupt",
     "F": "pre-declare auto-crit",
     "W": "restore 1 spent resource"
    }
   },
   {
    "id": "cls-coin-flip-arbiter-09",
    "name": "Split Pot",
    "kind": "spell",
    "elements": {
     "E": "share DR with ally",
     "A": "swap HP % with ally",
     "F": "split dmg to 2 foes",
     "W": "share heal with ally"
    }
   },
   {
    "id": "cls-coin-flip-arbiter-10",
    "name": "Jackpot",
    "kind": "spell",
    "elements": {
     "E": "immune to dmg 1 turn",
     "A": "take an extra turn",
     "F": "+3d6 jackpot burst",
     "W": "full heal + reset all"
    }
   }
  ]
 },
 {
  "id": "cls-stray-dog-vagabond",
  "name": "Stray-Dog Vagabond",
  "title": "Stray-Dog Vagabond (L)",
  "stat": "luck",
  "alternatives": [],
  "concept": "Chaotic survivor who attracts stray hounds, lucky ricochets, and improbable rescues.",
  "core": "",
  "abilities": [
   {
    "id": "cls-stray-dog-vagabond-01",
    "name": "Pack Whistle",
    "kind": "spell",
    "elements": {
     "E": "stray hound bodyblocks",
     "A": "summon hound 30 ft",
     "F": "hound bite +1d6",
     "W": "hound brings potion"
    }
   },
   {
    "id": "cls-stray-dog-vagabond-02",
    "name": "Ricochet",
    "kind": "skill",
    "elements": {
     "E": "deflect incoming arrow",
     "A": "bounce missed shot",
     "F": "+1d6 trick-shot dmg",
     "W": "hit target behind cover"
    }
   },
   {
    "id": "cls-stray-dog-vagabond-03",
    "name": "Scrap Luck",
    "kind": "skill",
    "elements": {
     "E": "improvise +2 shield",
     "A": "find item as bonus",
     "F": "find bomb/acid vial",
     "W": "find healing scrap"
    }
   },
   {
    "id": "cls-stray-dog-vagabond-04",
    "name": "Tail-Wag",
    "kind": "spell",
    "elements": {
     "E": "calm hostile beast",
     "A": "mount/ride stray fast",
     "F": "pack-tactics adv",
     "W": "beast guards camp"
    }
   },
   {
    "id": "cls-stray-dog-vagabond-05",
    "name": "Muddy Dodge",
    "kind": "skill",
    "elements": {
     "E": "+4 AC while prone",
     "A": "drop & stand free",
     "F": "fling mud blind",
     "W": "evade AoE automatically"
    }
   },
   {
    "id": "cls-stray-dog-vagabond-06",
    "name": "Bone Toss",
    "kind": "spell",
    "elements": {
     "E": "distract/taunt enemy",
     "A": "throw 30 ft bonus",
     "F": "hound pile-on +1d8",
     "W": "break enemy grapple"
    }
   },
   {
    "id": "cls-stray-dog-vagabond-07",
    "name": "Flea Bite",
    "kind": "spell",
    "elements": {
     "E": "disadvantage on casts",
     "A": "scurrying disengage",
     "F": "+1d4 poison itch",
     "W": "interrupt enemy spell"
    }
   },
   {
    "id": "cls-stray-dog-vagabond-08",
    "name": "Underdog",
    "kind": "skill",
    "elements": {
     "E": "DR 3 below half HP",
     "A": "+10 ft speed low HP",
     "F": "adv +1d6 below half",
     "W": "double healing below half"
    }
   },
   {
    "id": "cls-stray-dog-vagabond-09",
    "name": "Fence Hop",
    "kind": "skill",
    "elements": {
     "E": "ignore wall/obstacle",
     "A": "auto-escape grapple",
     "F": "vault-kick +1d6",
     "W": "vanish out of sight"
    }
   },
   {
    "id": "cls-stray-dog-vagabond-10",
    "name": "Miracle Mutt",
    "kind": "spell",
    "elements": {
     "E": "survive lethal at 1 HP",
     "A": "hound drags you 20 ft",
     "F": "hound mauls killer +3d6",
     "W": "heal 2d8 + clear all"
    }
   }
  ]
 },
 {
  "id": "cls-the-cartographer",
  "name": "The Cartographer",
  "title": "The Cartographer (Spatial Manipulator)",
  "stat": "intelligence",
  "alternatives": [],
  "concept": "Treats the battlefield as living parchment, wielding a brass compass-flail and shadow-pinning quills to fold, tear, and redraw terrain in real time.",
  "core": "Fold Space — Spend Ink/Survey Points to crease tiles together or tear impassable chasms.",
  "abilities": [
   {
    "id": "cls-the-cartographer-01",
    "name": "Fold Space",
    "kind": "spell",
    "elements": {
     "E": "lock creased tiles for 1 turn",
     "A": "pull two allies together 30 ft",
     "F": "crush foes caught in crease (+1d6)",
     "W": "remove terrain hazards in fold"
    }
   },
   {
    "id": "cls-the-cartographer-02",
    "name": "Torn Parchment",
    "kind": "spell",
    "elements": {
     "E": "create 15 ft impassable chasm",
     "A": "instant bonus action tear",
     "F": "jagged paper-cut edges (+1d8)",
     "W": "fill chasm with rushing water"
    }
   },
   {
    "id": "cls-the-cartographer-03",
    "name": "Shadow-Pin Quill",
    "kind": "spell",
    "elements": {
     "E": "restrain target speed 0",
     "A": "30 ft thrown quill range",
     "F": "+1d6 necrotic/piercing",
     "W": "suppress target teleportation"
    }
   },
   {
    "id": "cls-the-cartographer-04",
    "name": "Compass-Flail Swing",
    "kind": "spell",
    "elements": {
     "E": "knock target back 10 ft",
     "A": "+10 ft sweeping reach",
     "F": "+1d8 bludgeon on edge hit",
     "W": "pull self into target's space"
    }
   },
   {
    "id": "cls-the-cartographer-05",
    "name": "Scale Distortion",
    "kind": "spell",
    "elements": {
     "E": "shrink enemy size/reach",
     "A": "double ally movement in zone",
     "F": "magnify ally projectile dmg (+1d6)",
     "W": "expand healing aura radius +10 ft"
    }
   },
   {
    "id": "cls-the-cartographer-06",
    "name": "Contour Elevation",
    "kind": "spell",
    "elements": {
     "E": "raise 10 ft stone mesa cover",
     "A": "free high-ground vault",
     "F": "+1d8 plunging strike dmg",
     "W": "smooth slope for safe ally descent"
    }
   },
   {
    "id": "cls-the-cartographer-07",
    "name": "Legend Key",
    "kind": "spell",
    "elements": {
     "E": "grant allies +2 AC vs marked",
     "A": "share telepathic sight 60 ft",
     "F": "highlight weak spots (+1d6)",
     "W": "reveal invisible/illusions"
    }
   },
   {
    "id": "cls-the-cartographer-08",
    "name": "Margin Note",
    "kind": "spell",
    "elements": {
     "E": "trap enemy in side-pocket 1 turn",
     "A": "reaction step off the grid",
     "F": "burn margin for +2d6 fire",
     "W": "store 1 spell/item in margin"
    }
   },
   {
    "id": "cls-the-cartographer-09",
    "name": "Erase Line",
    "kind": "spell",
    "elements": {
     "E": "delete enemy cover/wall",
     "A": "clear difficult terrain path",
     "F": "wipe buffs with arcane static (+1d6)",
     "W": "cleanse 1 AoE spell/hazard"
    }
   },
   {
    "id": "cls-the-cartographer-10",
    "name": "Redraw Reality",
    "kind": "spell",
    "elements": {
     "E": "stun foes in 20 ft grid",
     "A": "swap positions of all creatures",
     "F": "+3d6 spatial rupture",
     "W": "reset party positions + 2d6 temp HP"
    }
   }
  ]
 },
 {
  "id": "cls-the-debt-collector",
  "name": "The Debt Collector",
  "title": "The Debt Collector (Karma & Resource Tank)",
  "stat": "charisma",
  "alternatives": [
   "endurance"
  ],
  "concept": "Heavy-armored enforcer carrying an iron-bound ledger tower shield and glowing seal gavel who logs incoming ally harm as enforceable enemy debt.",
  "core": "The Ledger — Absorb ally damage or conditions as stored Debt, then Foreclose to return it with interest.",
  "abilities": [
   {
    "id": "cls-the-debt-collector-01",
    "name": "The Ledger (Shield)",
    "kind": "spell",
    "elements": {
     "E": "+3 AC tower shield stance",
     "A": "reaction intercept 15 ft",
     "F": "reflect 1d6 thorns on block",
     "W": "absorb ally damage into Debt pool"
    }
   },
   {
    "id": "cls-the-debt-collector-02",
    "name": "Seal of Obligation",
    "kind": "spell",
    "elements": {
     "E": "-2 attack vs non-collectors",
     "A": "mark target 60 ft away",
     "F": "+1d6 radiant brand",
     "W": "track debtor through walls"
    }
   },
   {
    "id": "cls-the-debt-collector-03",
    "name": "Foreclose",
    "kind": "spell",
    "elements": {
     "E": "knock prone on payout",
     "A": "lunge 15 ft to cash in",
     "F": "deal stored Debt + 25% interest",
     "W": "heal half of interest dealt"
    }
   },
   {
    "id": "cls-the-debt-collector-04",
    "name": "Debt Transfer",
    "kind": "spell",
    "elements": {
     "E": "shift ally stun/root to self",
     "A": "bounce condition to enemy",
     "F": "+1d8 psychic guilt dmg",
     "W": "cleanse ally debuff on log"
    }
   },
   {
    "id": "cls-the-debt-collector-05",
    "name": "Gavel Slam",
    "kind": "spell",
    "elements": {
     "E": "deafen/daze 1 turn",
     "A": "shockwave cone 15 ft",
     "F": "+2d6 thunder/bludgeon",
     "W": "break enemy concentration"
    }
   },
   {
    "id": "cls-the-debt-collector-06",
    "name": "Escrow Ward",
    "kind": "spell",
    "elements": {
     "E": "DR 3 while holding Debt",
     "A": "move full speed in heavy plate",
     "F": "convert excess DR to fire aura",
     "W": "gain temp HP = stored Debt"
    }
   },
   {
    "id": "cls-the-debt-collector-07",
    "name": "Garnish Wages",
    "kind": "spell",
    "elements": {
     "E": "reduce enemy healing by half",
     "A": "siphon from 30 ft",
     "F": "wither target Str/attack",
     "W": "steal enemy temp HP/buffs"
    }
   },
   {
    "id": "cls-the-debt-collector-08",
    "name": "Collateral Seizure",
    "kind": "spell",
    "elements": {
     "E": "lock enemy weapon/focus",
     "A": "disarm as bonus action",
     "F": "shatter non-magic shield",
     "W": "hold seized item as AC bonus"
    }
   },
   {
    "id": "cls-the-debt-collector-09",
    "name": "Compound Penalty",
    "kind": "spell",
    "elements": {
     "E": "-1 enemy AC per unpaid turn",
     "A": "trigger at start of enemy turn",
     "F": "+1d6 stacking burn per turn",
     "W": "restore 1 class point on payout"
    }
   },
   {
    "id": "cls-the-debt-collector-10",
    "name": "Final Audit",
    "kind": "spell",
    "elements": {
     "E": "shackle target speed 0",
     "A": "teleport to primary debtor",
     "F": "+3d6 execution gavel",
     "W": "redistribute payout as party heal"
    }
   }
  ]
 },
 {
  "id": "cls-the-bell-ringer-campanologist",
  "name": "The Bell-Ringer / Campanologist",
  "title": "The Bell-Ringer / Campanologist (Acoustic Area Denial)",
  "stat": "strength",
  "alternatives": [
   "endurance"
  ],
  "concept": "Vestment-clad juggernaut lugging oversized bronze bells, tuning forks, and swinging censers to build physical resonance that shatters armor and spells.",
  "core": "Resonance Stacks — Strikes build air vibration until a threshold triggers a concussive shockwave.",
  "abilities": [
   {
    "id": "cls-the-bell-ringer-campanologist-01",
    "name": "Bronze Peal",
    "kind": "spell",
    "elements": {
     "E": "push foes back 10 ft",
     "A": "+5 ft heavy bell swing",
     "F": "+1d6 thunder + 1 Resonance",
     "W": "immune to own deafen/thunder"
    }
   },
   {
    "id": "cls-the-bell-ringer-campanologist-02",
    "name": "Tuning Fork Parry",
    "kind": "skill",
    "elements": {
     "E": "+3 AC vs melee/ranged",
     "A": "reaction catch projectile",
     "F": "+1d8 resonant riposte",
     "W": "build 1 Resonance on block"
    }
   },
   {
    "id": "cls-the-bell-ringer-campanologist-03",
    "name": "Spell-Shatter Toll",
    "kind": "spell",
    "elements": {
     "E": "silence target 1 turn",
     "A": "20 ft anti-magic pulse",
     "F": "+2d6 feedback vs casters",
     "W": "auto-dispel 1 active buff"
    }
   },
   {
    "id": "cls-the-bell-ringer-campanologist-04",
    "name": "Brittle Harmony",
    "kind": "skill",
    "elements": {
     "E": "-2 enemy AC (armor crack)",
     "A": "bonus action follow-up strike",
     "F": "ignore physical DR",
     "W": "shatter constructs/shields"
    }
   },
   {
    "id": "cls-the-bell-ringer-campanologist-05",
    "name": "Swinging Censer",
    "kind": "spell",
    "elements": {
     "E": "15 ft heavy smoke cover",
     "A": "15 ft chain-whirl reach",
     "F": "searing incense +1d6 fire",
     "W": "cleanse poison/fear in smoke"
    }
   },
   {
    "id": "cls-the-bell-ringer-campanologist-06",
    "name": "Dampened Vestments",
    "kind": "skill",
    "elements": {
     "E": "DR 2 all physical/thunder",
     "A": "ignore acoustic slow/knockback",
     "F": "store absorbed hit as thunder",
     "W": "resist force & psychic dmg"
    }
   },
   {
    "id": "cls-the-bell-ringer-campanologist-07",
    "name": "Sub-Bass Tremor",
    "kind": "spell",
    "elements": {
     "E": "knock all in 15 ft prone",
     "A": "create difficult rubble",
     "F": "+2d6 seismic shockwave",
     "W": "clear ground traps/webs"
    }
   },
   {
    "id": "cls-the-bell-ringer-campanologist-08",
    "name": "Overload Strike",
    "kind": "spell",
    "elements": {
     "E": "stun target 1 turn",
     "A": "instant dash-slam 15 ft",
     "F": "detonate all Resonance (+1d8/stack)",
     "W": "heal 1d6 per stack spent"
    }
   },
   {
    "id": "cls-the-bell-ringer-campanologist-09",
    "name": "Echo Chamber",
    "kind": "spell",
    "elements": {
     "E": "trap projectiles in ring",
     "A": "bounce shockwave off walls",
     "F": "double hit on cornered foes",
     "W": "extend buff/debuff 1 round"
    }
   },
   {
    "id": "cls-the-bell-ringer-campanologist-10",
    "name": "Cataclysmic Knell",
    "kind": "spell",
    "elements": {
     "E": "deafen + paralyze 1 turn",
     "A": "30 ft full-sphere burst",
     "F": "+4d6 siege thunder dmg",
     "W": "refresh party spell/ability slots"
    }
   }
  ]
 },
 {
  "id": "cls-the-taxidermist-scavenger-weaver",
  "name": "The Taxidermist / Scavenger-Weaver",
  "title": "The Taxidermist / Scavenger-Weaver (Modular Summoner)",
  "stat": "intelligence",
  "alternatives": [],
  "concept": "Battlefield artisan armed with upholstery needles, embalming vials, and enchanted sinew who stitches defeated enemy parts into bespoke minions mid-fight.",
  "core": "Grafting — Combine any two harvested parts (Pelt, Core, Plating, Wing, Venom) on the fly to assemble custom summons.",
  "abilities": [
   {
    "id": "cls-the-taxidermist-scavenger-weaver-01",
    "name": "Field Harvest",
    "kind": "spell",
    "elements": {
     "E": "harvest plating (+2 minion AC)",
     "A": "harvest as free reaction on kill",
     "F": "harvest volatile core (+1d6)",
     "W": "preserve 2 extra parts in satchel"
    }
   },
   {
    "id": "cls-the-taxidermist-scavenger-weaver-02",
    "name": "Rapid Stitch",
    "kind": "spell",
    "elements": {
     "E": "minion enters with temp HP",
     "A": "summon as bonus action",
     "F": "minion acts immediately",
     "W": "mend minion 2d6 HP at range"
    }
   },
   {
    "id": "cls-the-taxidermist-scavenger-weaver-03",
    "name": "Upholstery Needle",
    "kind": "spell",
    "elements": {
     "E": "pin enemy limb (-10 ft speed)",
     "A": "30 ft thrown sinew-tether",
     "F": "+1d6 bleed puncture",
     "W": "pull self or minion to target"
    }
   },
   {
    "id": "cls-the-taxidermist-scavenger-weaver-04",
    "name": "Chassis: Iron Plating",
    "kind": "spell",
    "elements": {
     "E": "+3 minion AC & DR 2",
     "A": "minion intercepts hits for ally",
     "F": "spiked body thorns +1d6",
     "W": "immune to poison/bleed"
    }
   },
   {
    "id": "cls-the-taxidermist-scavenger-weaver-05",
    "name": "Chassis: Winged Pelt",
    "kind": "spell",
    "elements": {
     "E": "minion evades AoE Dex saves",
     "A": "40 ft fly speed + flyby",
     "F": "dive-bomb slash +1d8",
     "W": "carry Small/Medium ally"
    }
   },
   {
    "id": "cls-the-taxidermist-scavenger-weaver-06",
    "name": "Organ: Volatile Core",
    "kind": "spell",
    "elements": {
     "E": "knockback aura on hit",
     "A": "+10 ft minion speed",
     "F": "+1d8 fire/lightning attacks",
     "W": "explode on death (2d6 AoE)"
    }
   },
   {
    "id": "cls-the-taxidermist-scavenger-weaver-07",
    "name": "Organ: Venom Gland",
    "kind": "spell",
    "elements": {
     "E": "poison imposes disadvantage",
     "A": "15 ft acid/spit range",
     "F": "+1d6 ongoing acid/poison",
     "W": "secrete healing salve for ally"
    }
   },
   {
    "id": "cls-the-taxidermist-scavenger-weaver-08",
    "name": "Embalming Flask",
    "kind": "spell",
    "elements": {
     "E": "stiffen enemy joints (slow)",
     "A": "20 ft splash toss",
     "F": "ignite fumes (+2d6 fire)",
     "W": "halt bleeding & stabilize ally"
    }
   },
   {
    "id": "cls-the-taxidermist-scavenger-weaver-09",
    "name": "Dual-Core Overdrive",
    "kind": "spell",
    "elements": {
     "E": "minion immune to stun/charm",
     "A": "minion gets 2 attacks/turn",
     "F": "+2d6 unstable energy",
     "W": "siphon minion HP to heal self"
    }
   },
   {
    "id": "cls-the-taxidermist-scavenger-weaver-10",
    "name": "Apex Chimera",
    "kind": "spell",
    "elements": {
     "E": "Large 3-part monstrosity",
     "A": "teleport minion 30 ft",
     "F": "+3d6 multi-element breath",
     "W": "split into 2 minions on death"
    }
   }
  ]
 },
 {
  "id": "cls-the-courier-post-rider",
  "name": "The Courier / Post-Rider",
  "title": "The Courier / Post-Rider (Momentum Skirmisher)",
  "stat": "agility",
  "alternatives": [],
  "concept": "Warzone messenger using hooked grappling poles, iron-reinforced mailbags, and signal flares to turn straight-line sprints and mid-fight item drops into lethal tactics.",
  "core": "Kinetic Routing — Gain scaling damage and AC based on straight-line movement, and \"deliver\" items directly into target inventories mid-sprint.",
  "abilities": [
   {
    "id": "cls-the-courier-post-rider-01",
    "name": "Straight-Line Charge",
    "kind": "skill",
    "elements": {
     "E": "+1 AC per 10 ft moved",
     "A": "+15 ft base speed",
     "F": "+1d6 dmg per 15 ft moved",
     "W": "ignore difficult terrain on dash"
    }
   },
   {
    "id": "cls-the-courier-post-rider-02",
    "name": "Express Delivery",
    "kind": "skill",
    "elements": {
     "E": "plant heavy/cursed item (slow)",
     "A": "slip item mid-move (no OA)",
     "F": "plant live bomb (+2d6 fire)",
     "W": "deliver healing potion to ally"
    }
   },
   {
    "id": "cls-the-courier-post-rider-03",
    "name": "Mailbag Bludgeon",
    "kind": "skill",
    "elements": {
     "E": "daze/knock prone on hit",
     "A": "swing as bonus action",
     "F": "+1d8 heavy parcel slam",
     "W": "store & draw items free"
    }
   },
   {
    "id": "cls-the-courier-post-rider-04",
    "name": "Grapple-Pole Vault",
    "kind": "skill",
    "elements": {
     "E": "land immune to prone",
     "A": "vault 20 ft over foes/walls",
     "F": "sweeping leg-trip +1d6",
     "W": "hook & pull ally out of danger"
    }
   },
   {
    "id": "cls-the-courier-post-rider-05",
    "name": "Neither Snow Nor Rain",
    "kind": "skill",
    "elements": {
     "E": "+2 all saving throws",
     "A": "immune to slow/root effects",
     "F": "resist cold & fire dmg",
     "W": "ignore 2 levels of exhaustion"
    }
   },
   {
    "id": "cls-the-courier-post-rider-06",
    "name": "Return to Sender",
    "kind": "skill",
    "elements": {
     "E": "catch thrown/ranged weapon",
     "A": "reaction throw back",
     "F": "+1d8 kinetic return dmg",
     "W": "redirect ally potion/scroll"
    }
   },
   {
    "id": "cls-the-courier-post-rider-07",
    "name": "Signal Flare",
    "kind": "spell",
    "elements": {
     "E": "blind foes in 15 ft",
     "A": "call supply drop in 1 turn",
     "F": "+1d6 flare burn + reveal",
     "W": "drop contains 2 potions/bombs"
    }
   },
   {
    "id": "cls-the-courier-post-rider-08",
    "name": "Slipstream Draft",
    "kind": "spell",
    "elements": {
     "E": "+2 AC vs opportunity attacks",
     "A": "allies in wake get +10 ft",
     "F": "sonic boom trail +1d6",
     "W": "clear smoke/gas behind self"
    }
   },
   {
    "id": "cls-the-courier-post-rider-09",
    "name": "Priority Stamp",
    "kind": "skill",
    "elements": {
     "E": "mark target (no reactions)",
     "A": "+15 ft speed toward target",
     "F": "auto-crit if moving 30+ ft",
     "W": "reset dash on target kill"
    }
   },
   {
    "id": "cls-the-courier-post-rider-10",
    "name": "Blitz Dispatch",
    "kind": "skill",
    "elements": {
     "E": "evade all damage during dash",
     "A": "triple movement + phase foes",
     "F": "+3d6 momentum strike",
     "W": "deliver items to 3 targets at once"
    }
   }
  ]
 },
 {
  "id": "cls-the-glassblower",
  "name": "The Glassblower",
  "title": "The Glassblower (Fragile Burst-Artillery)",
  "stat": "agility",
  "alternatives": [
   "intelligence"
  ],
  "concept": "Battlefield artisan wielding an iron blowpipe-staff, portable bellows-pack, and mineral dust pouches to shape crystalline weapons and detonate them into shrapnel.",
  "core": "Temper & Shatter — Alternate between Blow (create fragile glass constructs/armor) and Shatter (detonate creations for AoE bleed shrapnel).",
  "abilities": [
   {
    "id": "cls-the-glassblower-01",
    "name": "Blow: Glass Lance",
    "kind": "spell",
    "elements": {
     "E": "knockback 5 ft before break",
     "A": "60 ft blowgun needle/lance",
     "F": "+1d8 piercing + auto-shatter",
     "W": "leave jagged glass tile"
    }
   },
   {
    "id": "cls-the-glassblower-02",
    "name": "Blow: Crystalline Aegis",
    "kind": "spell",
    "elements": {
     "E": "+3 AC fragile glass shell",
     "A": "cast as bonus action",
     "F": "shatters on hit (2d6 cone)",
     "W": "absorb 12 dmg before break"
    }
   },
   {
    "id": "cls-the-glassblower-03",
    "name": "Shatter Detonation",
    "kind": "spell",
    "elements": {
     "E": "slow foes in shrapnel (-15 ft)",
     "A": "trigger from 60 ft away",
     "F": "+2d6 AoE bleed shrapnel",
     "W": "heal 1d4 per crystal shattered"
    }
   },
   {
    "id": "cls-the-glassblower-04",
    "name": "Obsidian Dust",
    "kind": "spell",
    "elements": {
     "E": "apply deep bleed (-1d4/turn)",
     "A": "quick-swap mineral pouch",
     "F": "+1d8 razor crit dmg",
     "W": "ignore slashing resistance"
    }
   },
   {
    "id": "cls-the-glassblower-05",
    "name": "Quartz Refraction",
    "kind": "spell",
    "elements": {
     "E": "blind foes in 15 ft flash",
     "A": "bounce beam off glass constructs",
     "F": "+2d6 radiant laser burn",
     "W": "create mirror decoy image"
    }
   },
   {
    "id": "cls-the-glassblower-06",
    "name": "Bellows Overheat",
    "kind": "spell",
    "elements": {
     "E": "melt metal armor (-1 AC)",
     "A": "15 ft cone superheated blast",
     "F": "+1d8 fire + vitrify sand",
     "W": "turn ground into glass tiles"
    }
   },
   {
    "id": "cls-the-glassblower-07",
    "name": "Glass Turret (Spire)",
    "kind": "spell",
    "elements": {
     "E": "15 ft tall obstacle/cover",
     "A": "deploy within 30 ft",
     "F": "fires 1d6 shards each turn",
     "W": "shatter to blind & bleed"
    }
   },
   {
    "id": "cls-the-glassblower-08",
    "name": "Caltrop Bloom",
    "kind": "spell",
    "elements": {
     "E": "15 ft lacerating glass floor",
     "A": "spread as reaction to dash",
     "F": "+1d6 dmg per 5 ft moved",
     "W": "allies step safely over glass"
    }
   },
   {
    "id": "cls-the-glassblower-09",
    "name": "Annealed Core",
    "kind": "spell",
    "elements": {
     "E": "constructs survive 1 extra hit",
     "A": "reshape broken glass free",
     "F": "double shatter radius (+10 ft)",
     "W": "recycle shards into temp HP"
    }
   },
   {
    "id": "cls-the-glassblower-10",
    "name": "Grand Chandelier",
    "kind": "spell",
    "elements": {
     "E": "pin/restrain foes under glass",
     "A": "drop from 30 ft ceiling/air",
     "F": "+4d6 catastrophic shrapnel",
     "W": "coat area in prismatic ward"
    }
   }
  ]
 },
 {
  "id": "cls-the-ossuary-palanquin-bearer",
  "name": "The Ossuary Palanquin-Bearer",
  "title": "The Ossuary Palanquin-Bearer (Cooperative Mount & Siege Tank)",
  "stat": "strength",
  "alternatives": [],
  "concept": "Hulking frontline necromancer who welds skeletal frames into mobile war-palanquins, bone-sleds, and shield-walls that allies physically ride and fire from.",
  "core": "Bone Chassis — Assemble 2–4 skeletons into a wearable exoskeleton or ridable siege platform that shares movement and cover with party members.",
  "abilities": [
   {
    "id": "cls-the-ossuary-palanquin-bearer-01",
    "name": "Ribcage Litter",
    "kind": "spell",
    "elements": {
     "E": "mounted ally gains +3 AC half-cover",
     "A": "move mounted ally at full speed",
     "F": "trample charge +1d8 bludgeon",
     "W": "split incoming dmg with mount"
    }
   },
   {
    "id": "cls-the-ossuary-palanquin-bearer-02",
    "name": "Femur Ballista",
    "kind": "spell",
    "elements": {
     "E": "pin target speed 0 on hit",
     "A": "+30 ft ally ranged weapon range",
     "F": "+1d8 bone-splinter bolt dmg",
     "W": "auto-reload using stray bones"
    }
   },
   {
    "id": "cls-the-ossuary-palanquin-bearer-03",
    "name": "Phalanx Link",
    "kind": "spell",
    "elements": {
     "E": "lock 3 skeletons into +4 AC wall",
     "A": "advance wall 15 ft as bonus action",
     "F": "spear-wall thrust +1d6",
     "W": "intercept AoE spells for allies"
    }
   },
   {
    "id": "cls-the-ossuary-palanquin-bearer-04",
    "name": "Marrow-Brace",
    "kind": "spell",
    "elements": {
     "E": "immune to knockback/prone",
     "A": "reaction step to block enemy charge",
     "F": "retaliatory shield-slam +1d6",
     "W": "regenerate 1d6 mount HP/turn"
    }
   },
   {
    "id": "cls-the-ossuary-palanquin-bearer-05",
    "name": "Catapult Toss",
    "kind": "spell",
    "elements": {
     "E": "stun landed target 1 turn",
     "A": "launch willing ally or ghoul 30 ft",
     "F": "+2d6 meteor-drop impact",
     "W": "negate fall damage for launched ally"
    }
   },
   {
    "id": "cls-the-ossuary-palanquin-bearer-06",
    "name": "Spine-Whip Grapple",
    "kind": "spell",
    "elements": {
     "E": "restrain target on hit",
     "A": "+15 ft reach with bone-chain",
     "F": "+1d6 necrotic constriction",
     "W": "pull target adjacent to melee ally"
    }
   },
   {
    "id": "cls-the-ossuary-palanquin-bearer-07",
    "name": "Relic Standard",
    "kind": "spell",
    "elements": {
     "E": "allies within 15 ft get +2 saves",
     "A": "+10 ft ally movement aura",
     "F": "allies deal +1d4 necrotic dmg",
     "W": "cleanse fear/charm in aura"
    }
   },
   {
    "id": "cls-the-ossuary-palanquin-bearer-08",
    "name": "Graft-Harness",
    "kind": "spell",
    "elements": {
     "E": "wear skeleton as +2 AC plate",
     "A": "extra melee attack per turn",
     "F": "+1d8 heavy unarmed/cleave",
     "W": "absorb minion HP when reduced to 0"
    }
   },
   {
    "id": "cls-the-ossuary-palanquin-bearer-09",
    "name": "Charnel Ram",
    "kind": "spell",
    "elements": {
     "E": "breach doors/walls automatically",
     "A": "dash through enemy spaces",
     "F": "+2d6 siege crush dmg",
     "W": "gain temp HP = half dmg dealt"
    }
   },
   {
    "id": "cls-the-ossuary-palanquin-bearer-10",
    "name": "Behemoth Colonnade",
    "kind": "spell",
    "elements": {
     "E": "Huge 4-ally bone fortress",
     "A": "teleport fortress 20 ft",
     "F": "+3d6 volley from all riders",
     "W": "rebuild destroyed limbs instantly"
    }
   }
  ]
 },
 {
  "id": "cls-the-soul-lantern-shepherd",
  "name": "The Soul-Lantern Shepherd",
  "title": "The Soul-Lantern Shepherd (Tactical Sightline & Spirit-Link Scout)",
  "stat": "perception",
  "alternatives": [],
  "concept": "Blindfolded guide carrying a multi-wicked brass lantern housing departed spirits that act as shared eyes, flanking beacons, and projectile spotters for the party.",
  "core": "Wick-Tether — Attach floating wraith-sparks to allies or enemies, allowing party members to see through walls, share flanking, and curve shots around cover.",
  "abilities": [
   {
    "id": "cls-the-soul-lantern-shepherd-01",
    "name": "Specter Beacon",
    "kind": "spell",
    "elements": {
     "E": "negate enemy cover/concealment",
     "A": "place spirit eye 60 ft away",
     "F": "allies gain +1d6 dmg vs lit foe",
     "W": "reveal invisible/ethereal foes"
    }
   },
   {
    "id": "cls-the-soul-lantern-shepherd-02",
    "name": "Poltergeist Flank",
    "kind": "spell",
    "elements": {
     "E": "impose disadvantage on enemy attacks",
     "A": "spirit teleports behind target",
     "F": "grant melee ally automatic flank",
     "W": "spirit absorbs 1 opportunity attack"
    }
   },
   {
    "id": "cls-the-soul-lantern-shepherd-03",
    "name": "Cold-Spot Snare",
    "kind": "spell",
    "elements": {
     "E": "freeze ground (speed halved)",
     "A": "trigger trap from 40 ft",
     "F": "+1d8 chill-burn psychic/cold",
     "W": "extinguish non-magical flames"
    }
   },
   {
    "id": "cls-the-soul-lantern-shepherd-04",
    "name": "Astral Periscope",
    "kind": "spell",
    "elements": {
     "E": "+2 AC vs unseen attackers",
     "A": "party shares darkvision/truesight",
     "F": "+1d6 ranged crit range (19–20)",
     "W": "see through 5 ft of solid stone"
    }
   },
   {
    "id": "cls-the-soul-lantern-shepherd-05",
    "name": "Banshee Ping",
    "kind": "spell",
    "elements": {
     "E": "deafen & rattle concentration",
     "A": "30 ft echo pulse",
     "F": "+1d6 sonic/necrotic shock",
     "W": "highlight enemy weak saves"
    }
   },
   {
    "id": "cls-the-soul-lantern-shepherd-06",
    "name": "Guided Ricochet",
    "kind": "spell",
    "elements": {
     "E": "ignore wind/range penalties",
     "A": "spirit bends ally arrow 90 degrees",
     "F": "+1d8 ghost-guided precision",
     "W": "return missed ally arrow/dagger"
    }
   },
   {
    "id": "cls-the-soul-lantern-shepherd-07",
    "name": "Death-Rattle Warning",
    "kind": "spell",
    "elements": {
     "E": "party immune to surprise",
     "A": "+3 party initiative",
     "F": "reaction counter-shot by ally",
     "W": "warn ally to reroll 1 failed save"
    }
   },
   {
    "id": "cls-the-soul-lantern-shepherd-08",
    "name": "Ectoplasm Trail",
    "kind": "spell",
    "elements": {
     "E": "slow enemies crossing trail",
     "A": "allies move +15 ft along trail",
     "F": "ignite trail for +1d6 soulfire",
     "W": "mask party scent and tracks"
    }
   },
   {
    "id": "cls-the-soul-lantern-shepherd-09",
    "name": "Medium's Possess",
    "kind": "spell",
    "elements": {
     "E": "lock enemy reaction for 1 turn",
     "A": "force enemy to move 10 ft",
     "F": "force enemy to strike ally (+1d6)",
     "W": "siphon enemy buff to party"
    }
   },
   {
    "id": "cls-the-soul-lantern-shepherd-10",
    "name": "Lantern Eclipse",
    "kind": "spell",
    "elements": {
     "E": "20 ft shroud of spirit fog",
     "A": "allies teleport between wicks",
     "F": "+3d6 mass spirit-swarm tear",
     "W": "revive downed ally at 1 HP"
    }
   }
  ]
 },
 {
  "id": "cls-the-bile-vicar-blood-bellows",
  "name": "The Bile-Vicar / Blood-Bellows",
  "title": "The Bile-Vicar / Blood-Bellows (Symbiotic HP & Condition Pooler)",
  "stat": "endurance",
  "alternatives": [],
  "concept": "Plague-doctor juggernaut who links the circulatory systems of the party and their undead minions into a single shared vitality reservoir.",
  "core": "Sanguine Conduit — Pool HP across yourself, allies, and undead Thralls so no single member drops while the Thralls still stand.",
  "abilities": [
   {
    "id": "cls-the-bile-vicar-blood-bellows-01",
    "name": "Thrall Transfusion",
    "kind": "spell",
    "elements": {
     "E": "redirect ally dmg to zombie",
     "A": "link new target as bonus action",
     "F": "overcharge zombie (+1d6 slam)",
     "W": "drain zombie HP to heal ally 2d6"
    }
   },
   {
    "id": "cls-the-bile-vicar-blood-bellows-02",
    "name": "Clot-Shield",
    "kind": "spell",
    "elements": {
     "E": "+3 AC hardened blood-crust",
     "A": "reaction shield ally 20 ft",
     "F": "thorns acid/necrotic +1d6",
     "W": "grant ally 15 temp HP"
    }
   },
   {
    "id": "cls-the-bile-vicar-blood-bellows-03",
    "name": "Miasma Vent",
    "kind": "spell",
    "elements": {
     "E": "impose disadvantage (Con save)",
     "A": "15 ft mobile poison cloud",
     "F": "+1d6 ongoing acid/poison",
     "W": "party is immune & heals 1d4/turn"
    }
   },
   {
    "id": "cls-the-bile-vicar-blood-bellows-04",
    "name": "Rigor Mortis Brace",
    "kind": "spell",
    "elements": {
     "E": "DR 3 physical for self & thralls",
     "A": "thralls ignore difficult terrain",
     "F": "retaliatory bite +1d8",
     "W": "thralls survive lethal hit at 1 HP"
    }
   },
   {
    "id": "cls-the-bile-vicar-blood-bellows-05",
    "name": "Purge Boil",
    "kind": "spell",
    "elements": {
     "E": "knockback 10 ft on pop",
     "A": "detonate thrall from 40 ft",
     "F": "+2d6 necrotic/acid splash",
     "W": "cleanse 1 poison/disease on ally"
    }
   },
   {
    "id": "cls-the-bile-vicar-blood-bellows-06",
    "name": "Leech-Swarm",
    "kind": "spell",
    "elements": {
     "E": "slow target speed by 15 ft",
     "A": "swarm jumps to new foe on kill",
     "F": "+1d6 bleed per turn",
     "W": "convert bleed dmg into party heal"
    }
   },
   {
    "id": "cls-the-bile-vicar-blood-bellows-07",
    "name": "Corpse-Stitch Medic",
    "kind": "spell",
    "elements": {
     "E": "+2 death saves for nearby allies",
     "A": "rush 20 ft to downed ally",
     "F": "shock-jolt +1d6 lightning",
     "W": "stabilize & raise with 2d8 temp HP"
    }
   },
   {
    "id": "cls-the-bile-vicar-blood-bellows-08",
    "name": "Fever Overdrive",
    "kind": "spell",
    "elements": {
     "E": "immune to stun/paralysis",
     "A": "+10 ft speed & extra attack",
     "F": "+1d8 necrotic weapon aura",
     "W": "spend 5 HP to reroll any save"
    }
   },
   {
    "id": "cls-the-bile-vicar-blood-bellows-09",
    "name": "Ichor Anchor",
    "kind": "spell",
    "elements": {
     "E": "root enemies in 10 ft slick",
     "A": "slide 15 ft without OAs",
     "F": "ignite ichor for +2d6 fire",
     "W": "extinguish fire & acid on party"
    }
   },
   {
    "id": "cls-the-bile-vicar-blood-bellows-10",
    "name": "Immortal Choir",
    "kind": "spell",
    "elements": {
     "E": "party cannot drop below 1 HP 1 turn",
     "A": "instant mass-link 60 ft",
     "F": "+3d6 crimson nova",
     "W": "equalize & heal all party HP +2d8"
    }
   }
  ]
 },
 {
  "id": "cls-the-choir-master-of-the-damned",
  "name": "The Choir-Master of the Damned",
  "title": "The Choir-Master of the Damned (Cooperative Undead Buff & Chant Leader)",
  "stat": "charisma",
  "alternatives": [],
  "concept": "Theatrical necromancer-conductor who leads living allies and resurrected choirs in call-and-response dirges that synchronize attacks and share class features.",
  "core": "Call & Response — When you command an undead minion to act, a chosen living ally can immediately echo the action as a reaction (and vice versa).",
  "abilities": [
   {
    "id": "cls-the-choir-master-of-the-damned-01",
    "name": "Harmonic Echo",
    "kind": "spell",
    "elements": {
     "E": "ally & minion gain +2 AC",
     "A": "ally makes free reaction attack",
     "F": "+1d6 synchronized strike dmg",
     "W": "both gain 1d6 temp HP"
    }
   },
   {
    "id": "cls-the-choir-master-of-the-damned-02",
    "name": "Dirge of Dread",
    "kind": "spell",
    "elements": {
     "E": "frighten foes in 20 ft cone",
     "A": "enemies must flee 10 ft",
     "F": "+1d8 psychic/necrotic wail",
     "W": "break enemy concentration"
    }
   },
   {
    "id": "cls-the-choir-master-of-the-damned-03",
    "name": "Borrowed Skill",
    "kind": "spell",
    "elements": {
     "E": "minion gains ally's shield/armor",
     "A": "minion uses ally's movement",
     "F": "minion uses ally's weapon dice",
     "W": "ally uses minion's undead traits"
    }
   },
   {
    "id": "cls-the-choir-master-of-the-damned-04",
    "name": "Danse Macabre",
    "kind": "spell",
    "elements": {
     "E": "immune to grapple/restrain",
     "A": "swap places of ally & minion",
     "F": "+1d6 slashing/necrotic whirl",
     "W": "free disengage for both"
    }
   },
   {
    "id": "cls-the-choir-master-of-the-damned-05",
    "name": "Ventriloquist Curse",
    "kind": "spell",
    "elements": {
     "E": "taunt enemy onto durable thrall",
     "A": "cast spells through minion",
     "F": "+1d8 psychic backlash",
     "W": "redirect enemy spell to thrall"
    }
   },
   {
    "id": "cls-the-choir-master-of-the-damned-06",
    "name": "Encore",
    "kind": "spell",
    "elements": {
     "E": "prevent minion death once",
     "A": "reset ally or minion reaction",
     "F": "repeat last attack at +1d6",
     "W": "restore 1 spent low-level slot"
    }
   },
   {
    "id": "cls-the-choir-master-of-the-damned-07",
    "name": "Crescendo",
    "kind": "spell",
    "elements": {
     "E": "-2 enemy saves in 15 ft",
     "A": "+10 ft party speed per round",
     "F": "+1d4 stacking dmg each turn",
     "W": "cleanse fear/charm/sleep"
    }
   },
   {
    "id": "cls-the-choir-master-of-the-damned-08",
    "name": "Soul-Covenant",
    "kind": "spell",
    "elements": {
     "E": "split damage 50/50 with thrall",
     "A": "60 ft telepathic party link",
     "F": "avenge downed ally (+2d6)",
     "W": "transfer healing between targets"
    }
   },
   {
    "id": "cls-the-choir-master-of-the-damned-09",
    "name": "Gilded Skull",
    "kind": "spell",
    "elements": {
     "E": "command/charm undead or NPC",
     "A": "instant social/combat check",
     "F": "intimidate check as bonus action",
     "W": "gain temp HP = Cha mod x2"
    }
   },
   {
    "id": "cls-the-choir-master-of-the-damned-10",
    "name": "Grand Requiem",
    "kind": "spell",
    "elements": {
     "E": "stun all enemies in 30 ft 1 turn",
     "A": "entire party & horde takes move",
     "F": "+3d6 mass necrotic chorus",
     "W": "raise fallen foes as temporary allies"
    }
   }
  ]
 },
 {
  "id": "cls-the-phylactery-artificer",
  "name": "The Phylactery Artificer",
  "title": "The Phylactery Artificer (Soul-Battery & Co-Op Gear Necromancer)",
  "stat": "intelligence",
  "alternatives": [],
  "concept": "Arcane engineer who traps souls inside brass capacitors and slots them directly into party weapons, shields, and modular clockwork-undead.",
  "core": "Soul-Cell Slotting — Harvest Soul Charges on kills and plug them into allies' gear or undead constructs to power custom modes.",
  "abilities": [
   {
    "id": "cls-the-phylactery-artificer-01",
    "name": "Soul-Capacitor",
    "kind": "spell",
    "elements": {
     "E": "store up to 4 Soul Charges",
     "A": "harvest soul from 60 ft",
     "F": "overload cell for +1d8 force",
     "W": "convert 1 charge to 2d6 heal"
    }
   },
   {
    "id": "cls-the-phylactery-artificer-02",
    "name": "Wraith-Core Blade",
    "kind": "spell",
    "elements": {
     "E": "ignore physical/armor DR",
     "A": "+10 ft spectral slash reach",
     "F": "ally weapon deals +1d6 necrotic",
     "W": "siphon 5 HP per hit to wielder"
    }
   },
   {
    "id": "cls-the-phylactery-artificer-03",
    "name": "Banshee Aegis",
    "kind": "spell",
    "elements": {
     "E": "+3 AC soul-barrier on ally",
     "A": "reaction knockback 10 ft",
     "F": "shatter barrier for 2d6 sonic",
     "W": "absorb 1 incoming spell effect"
    }
   },
   {
    "id": "cls-the-phylactery-artificer-04",
    "name": "Necro-Turret",
    "kind": "spell",
    "elements": {
     "E": "skull-sentry provides cover",
     "A": "deploy within 30 ft bonus action",
     "F": "fires 1d8 soul-bolts each turn",
     "W": "allies near sentry get +2 saves"
    }
   },
   {
    "id": "cls-the-phylactery-artificer-05",
    "name": "Soul-Tether",
    "kind": "spell",
    "elements": {
     "E": "anchor enemy (cannot teleport)",
     "A": "pull ally toward anchored foe",
     "F": "+1d6 arc-lightning between duo",
     "W": "share buffs across tether"
    }
   },
   {
    "id": "cls-the-phylactery-artificer-06",
    "name": "Bone-Golem Rig",
    "kind": "spell",
    "elements": {
     "E": "summon armored construct",
     "A": "ally can pilot golem inside",
     "F": "+2d6 heavy gauntlet slam",
     "W": "repair golem 2d6 as bonus action"
    }
   },
   {
    "id": "cls-the-phylactery-artificer-07",
    "name": "Overclock Pulse",
    "kind": "spell",
    "elements": {
     "E": "construct immune to slow/stun",
     "A": "ally & construct get +15 ft speed",
     "F": "+1d6 fire/lightning on all hits",
     "W": "refresh 1 ally cooldown/reaction"
    }
   },
   {
    "id": "cls-the-phylactery-artificer-08",
    "name": "Phylactery Backup",
    "kind": "spell",
    "elements": {
     "E": "save ally from death (1 HP)",
     "A": "teleport downed ally to self",
     "F": "blast attacker for 2d8 necrotic",
     "W": "restore ally with 2d8 temp HP"
    }
   },
   {
    "id": "cls-the-phylactery-artificer-09",
    "name": "Entropy Siphon",
    "kind": "spell",
    "elements": {
     "E": "strip 1 enemy magical buff",
     "A": "drain from 40 ft (1d4 actual enemy mana; no mana gained)",
     "F": "+1d8 necrotic burn",
     "W": "recharge 1 Soul-Capacitor"
    }
   },
   {
    "id": "cls-the-phylactery-artificer-10",
    "name": "Lich-Engine",
    "kind": "spell",
    "elements": {
     "E": "20 ft anti-magic/DR dome",
     "A": "party takes extra bonus action",
     "F": "+3d6 soul-beam artillery",
     "W": "infinite Soul Charges for 1 min"
    }
   }
  ]
 },
 {
  "id": "cls-the-shadow-puppeteer",
  "name": "The Shadow-Puppeteer",
  "title": "The Shadow-Puppeteer (Thread-Strung Marionette & Ally-Yanker)",
  "stat": "agility",
  "alternatives": [],
  "concept": "Acrobat-necromancer who attaches razor-thin shadow-silk from their fingertips to corpses, enemies, and willing allies to swing them across the battlefield like marionettes.",
  "core": "Marionette Strings — Tether up to 3 targets (corpses or allies) to sling-shot allies out of danger, puppet corpses into flank attacks, or trip enemies.",
  "abilities": [
   {
    "id": "cls-the-shadow-puppeteer-01",
    "name": "Corpse-String",
    "kind": "spell",
    "elements": {
     "E": "puppet blocks incoming hit",
     "A": "move corpse 20 ft as bonus action",
     "F": "corpse lunges for +1d6 slash",
     "W": "re-animate corpse with 10 HP"
    }
   },
   {
    "id": "cls-the-shadow-puppeteer-02",
    "name": "Ally Sling-Shot",
    "kind": "spell",
    "elements": {
     "E": "ally gains +2 AC mid-flight",
     "A": "yank ally 25 ft without OAs",
     "F": "ally's next melee hit deals +1d8",
     "W": "break grapple/root on yanked ally"
    }
   },
   {
    "id": "cls-the-shadow-puppeteer-03",
    "name": "Razor-Wire Web",
    "kind": "spell",
    "elements": {
     "E": "15 ft difficult terrain trap",
     "A": "string wires between 2 walls free",
     "F": "+1d6 slashing per 5 ft moved",
     "W": "allies pass through wires safely"
    }
   },
   {
    "id": "cls-the-shadow-puppeteer-04",
    "name": "Cross-Bar Tango",
    "kind": "spell",
    "elements": {
     "E": "impose disadvantage on enemy",
     "A": "swap positions with tethered corpse",
     "F": "+1d6 sneak/flank dmg",
     "W": "drop enemy target lock/aggro"
    }
   },
   {
    "id": "cls-the-shadow-puppeteer-05",
    "name": "Limb-Lock",
    "kind": "spell",
    "elements": {
     "E": "restrain enemy arms/weapon",
     "A": "reaction thread-snare 30 ft",
     "F": "+1d6 constriction bleed",
     "W": "disarm enemy item into own hand"
    }
   },
   {
    "id": "cls-the-shadow-puppeteer-06",
    "name": "Guillotine Drop",
    "kind": "spell",
    "elements": {
     "E": "knock target prone",
     "A": "leap 20 ft above target",
     "F": "+2d6 falling wire-garrote",
     "W": "silent landing & hide check"
    }
   },
   {
    "id": "cls-the-shadow-puppeteer-07",
    "name": "Tandem Strike",
    "kind": "spell",
    "elements": {
     "E": "pin enemy between ally & corpse",
     "A": "corpse & ally strike simultaneously",
     "F": "+1d8 combo precision dmg",
     "W": "heal 1d6 when combo hits"
    }
   },
   {
    "id": "cls-the-shadow-puppeteer-08",
    "name": "Spool-Vault",
    "kind": "spell",
    "elements": {
     "E": "evade AoE Dex saves",
     "A": "grapple-swing 30 ft to high ground",
     "F": "kick-off strike +1d6",
     "W": "negate up to 40 ft fall dmg"
    }
   },
   {
    "id": "cls-the-shadow-puppeteer-09",
    "name": "Ventriloquist Dummy",
    "kind": "spell",
    "elements": {
     "E": "decoy absorbs 1 full attack",
     "A": "teleport to decoy when hit",
     "F": "decoy explodes for 2d6 shadow",
     "W": "cleanse 1 debuff on swap"
    }
   },
   {
    "id": "cls-the-shadow-puppeteer-10",
    "name": "Grand Guignol",
    "kind": "spell",
    "elements": {
     "E": "restrain up to 4 enemies",
     "A": "puppet all corpses & allies 30 ft",
     "F": "+3d6 mass thread-shred",
     "W": "refresh all ally reactions"
    }
   }
  ]
 },
 {
  "id": "cls-the-grave-robber-gambler",
  "name": "The Grave-Robber Gambler",
  "title": "The Grave-Robber Gambler (Corpse-Loot & Roulette Necromancer)",
  "stat": "luck",
  "alternatives": [],
  "concept": "Superstitious tomb-raider who rolls carved finger-bones to animate random dead, fish forgotten relics out of corpses, and gamble with death saves.",
  "core": "Knucklebones — Roll bone-dice when creatures die to summon unpredictable undead archetypes and pull random potions, bombs, or weapons from their pockets.",
  "abilities": [
   {
    "id": "cls-the-grave-robber-gambler-01",
    "name": "Roll the Bones",
    "kind": "spell",
    "elements": {
     "E": "summon armored bone-brute",
     "A": "summon fast skeletal hound",
     "F": "summon exploding ember-skull",
     "W": "summon healing spirit-wisp"
    }
   },
   {
    "id": "cls-the-grave-robber-gambler-02",
    "name": "Corpse-Pocket",
    "kind": "spell",
    "elements": {
     "E": "find +2 makeshift shield",
     "A": "loot corpse from 30 ft free",
     "F": "find volatile alchemist bomb",
     "W": "find healing potion for ally"
    }
   },
   {
    "id": "cls-the-grave-robber-gambler-03",
    "name": "Dead Man's Hand",
    "kind": "spell",
    "elements": {
     "E": "turn enemy crit into normal hit",
     "A": "reaction swap dice with minion",
     "F": "turn own miss into auto-hit",
     "W": "turn ally failed death save to 20"
    }
   },
   {
    "id": "cls-the-grave-robber-gambler-04",
    "name": "Borrowed Time",
    "kind": "spell",
    "elements": {
     "E": "ally survives 0 HP for 1 turn",
     "A": "ally gets free move/attack",
     "F": "+2d6 desperate strike dmg",
     "W": "heal ally 2d6 if they score a kill"
    }
   },
   {
    "id": "cls-the-grave-robber-gambler-05",
    "name": "Poltergeist Ricochet",
    "kind": "spell",
    "elements": {
     "E": "deflect enemy projectile",
     "A": "bounce missed shot to 2nd foe",
     "F": "+1d6 trick-shot necrotic",
     "W": "hit enemy behind full cover"
    }
   },
   {
    "id": "cls-the-grave-robber-gambler-06",
    "name": "Curse Roulette",
    "kind": "spell",
    "elements": {
     "E": "blind/slow random enemy",
     "A": "bounce hex on enemy death",
     "F": "+1d8 random elemental burst",
     "W": "transfer ally curse to minion"
    }
   },
   {
    "id": "cls-the-grave-robber-gambler-07",
    "name": "Grave-Digger's Spade",
    "kind": "spell",
    "elements": {
     "E": "dig instant half-cover pit",
     "A": "trip/flip enemy 10 ft",
     "F": "+1d8 heavy shovel crit",
     "W": "unearth hidden chest/item"
    }
   },
   {
    "id": "cls-the-grave-robber-gambler-08",
    "name": "Snake-Eyes Hex",
    "kind": "spell",
    "elements": {
     "E": "enemy rolls twice, takes lower",
     "A": "trigger when enemy targets ally",
     "F": "+1d6 psychic jinx dmg",
     "W": "regain 1 luck/class point"
    }
   },
   {
    "id": "cls-the-grave-robber-gambler-09",
    "name": "coffin-Dodger",
    "kind": "spell",
    "elements": {
     "E": "+4 AC while prone or low HP",
     "A": "drop prone & stand free",
     "F": "surprise ankle-stab +1d8",
     "W": "evade AoE damage completely"
    }
   },
   {
    "id": "cls-the-grave-robber-gambler-10",
    "name": "Jackpot Resurrection",
    "kind": "spell",
    "elements": {
     "E": "raise all corpses in 30 ft",
     "A": "entire undead horde acts immediately",
     "F": "+3d6 necrotic slot-burst",
     "W": "full heal 1 ally + reset abilities"
    }
   }
  ]
 }
]);
export const SUBCLASS_BY_ID=new Map(SUBCLASSES.map(c=>[c.id,c]));
export const SUBCLASS_ABILITIES=new Map(SUBCLASSES.flatMap(c=>c.abilities.map(a=>[a.id,{...a,stat:c.stat,classId:c.id}])));
