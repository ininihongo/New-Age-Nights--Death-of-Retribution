import {proceduralLearned} from './procedural-special.mjs';
import {extraSubclassEffect} from './subclass-effects-extra.mjs';
export const SUBCLASS_LETTERS=['E','A','F','W'];
export function canonicalSubclassLetters(letters){
 if(!Array.isArray(letters)||!letters.length||letters.length>4||new Set(letters).size!==letters.length||letters.some(l=>!SUBCLASS_LETTERS.includes(l)))return null;
 return SUBCLASS_LETTERS.filter(l=>letters.includes(l));
}
// One realm tile is five tabletop feet. One turn is six wall seconds.
// Timed effects use the engine's existing wall-time status API. Dice are
// rolled by the authority and not by the user's request.
const status=(id,duration=6,magnitude=1,target='foe')=>({op:'status',id,duration,magnitude,target});
const amount=(op,n,target='self')=>({op,amount:n,target});
const dice=(op,n,d,target='foe')=>({op,dice:[n,d],target});
const range=ft=>({op:'range',distance:ft/5});
const movement=(op,ft,target='foe')=>({op,distance:ft/5,target});
const exact={
 'Carillon Volley':{E:status('root'),A:{op:'chain',amount:2},F:dice('damage',1,8),W:amount('stamina',1)},
 'Moat Drag':{E:status('root'),A:movement('pull',15),F:status('burn',6,1.5),W:{op:'extinguish',target:'self'}},
 'Mortar Pop':{E:status('blind',6,1),A:{...range(15),cone:true},F:{...dice('damage',1,8),damageType:'shrapnel'}},
 'Crucible Throw':{A:{...range(20),bonus:true},F:dice('damage',2,6)},
 'Belfry Brace':{E:{op:'buff',key:'physicalDR',amount:2,target:'self',duration:6},A:movement('move',5,'self'),W:{op:'cleanse',ids:['slow','root'],target:'self'}},
 'Shadow-Pin Quill':{E:status('root'),A:range(30),F:null},
 'Compass-Flail Swing':{E:movement('push',10),A:{...range(10),bonus:true},F:null,W:{op:'approach',target:'self'}},
 'Vein Snipe':{},
 'Cold-Spot Snare':{E:null,F:null,W:null},
 'Valve Vent':{E:movement('push',10,'foes'),A:movement('move',15,'self'),F:dice('damage',1,8),W:{op:'cleanse',ids:['blind','acid'],target:'self',count:2}},
 'Purge Boil':{E:null,A:null,F:null,W:null},
 'Clot-Shield':{W:amount('shield',15,'ally')},
 'Signal Flare':{E:{...status('blind',6,1,'foes'),radius:3},F:null},
 'Toll of Rust':{F:[status('acid',6,1.5),status('burn',6,1.5)]},
 'Sovereign Span':{},
 'Leech Purge':{W:null},
 'Undertow Pull':{A:movement('pull',15),F:dice('damage',2,6),W:{op:'healDamage',target:'self',factor:.5}},
 'Tariff Slam':{F:{...dice('damage',1,8),damageType:'bludgeon'},W:{op:'shield',target:'self',stat:'strength'}},
 'Gasket Patch':{W:null},
 'Surface Surge':{E:{op:'shield',target:'self',stat:'endurance',factor:2},F:dice('damage',2,6),W:null},
 'Ash Vow':{W:null},
 'Tarnish Tell':{},
 'Phylactery Backup':{},
};
// Deliberately narrow grammar. Conditions, unsupported damage types,
// dice advantages, summons, inventories, and world edits are not silently
// replaced with generic damage. Such combinations cannot activate yet.
export function subclassEffect(ability,letter){
 if(!ability?.elements||!SUBCLASS_LETTERS.includes(letter))return null;
 const authored=extraSubclassEffect(ability,letter);
 if(authored===false)return null;
 if(authored)return authored;
 const table=exact[ability.name];
 if(table&&Object.hasOwn(table,letter))return table[letter];
 const d=String(ability.elements[letter]??'').trim().toLowerCase();
 let m;
 // Tabletop AC translates to flat physical absorption for one six-second round.
 if((m=/^\+(\d+) ac(?: (?:stance|self|for 1 turn|1 turn))?$/.exec(d)))return {op:'buff',key:'physicalDR',amount:Number(m[1]),duration:6,target:'self'};
 if((m=/^(?:grant|give) ally \+(\d+) ac(?: 1 turn| for 1 turn)?$/.exec(d)))return {op:'buff',key:'physicalDR',amount:Number(m[1]),duration:6,target:'ally'};
 if((m=/^(?:stun)(?: target)? 1 turn$/.exec(d)))return status('stun');
 if(/^(?:restrain target(?: speed 0)?|pin target speed 0|root target|root enemy|lock target speed 0)$/.test(d))return status('root');
 if(/^(?:blind)(?: target)? 1 turn$/.test(d))return status('blind',6,1);
 if((m=/^(?:knock target back|push (?:target|foes) back|knockback|push) (\d+) ft$/.exec(d)))return movement('push',Number(m[1]));
 if((m=/^(?:pull|drag) (\d+) ft(?: toward self)?$/.exec(d)))return movement('pull',Number(m[1]));
 if((m=/^(?:step|dash|jet-dash|burst dash|free) (\d+) ft(?: free| spring| step)?$/.exec(d)))return movement('move',Number(m[1]),'self');
 if((m=/^(\+)?(\d+) ft (?:throw |toss |cone |signal |echo |splash |chain )?range$/.exec(d)))return {...range(Number(m[2])),bonus:!!m[1]};
 if((m=/^(?:restore|recover|regain) (\d+) stamina$/.exec(d)))return amount('stamina',Number(m[1]));
 if((m=/^(?:heal|restore) (\d+) hp(?: to self)?$/.exec(d)))return amount('heal',Number(m[1]));
 if((m=/^heal (\d+)d(\d+)(?: hp)?(?: to self)?$/.exec(d)))return dice('heal',Number(m[1]),Number(m[2]),'self');
 if((m=/^(?:grant ally|give ally) (\d+) temp hp$/.exec(d)))return amount('shield',Number(m[1]),'ally');
 if((m=/^(?:gain|grant self) (\d+)d(\d+) temp hp$/.exec(d)))return dice('shield',Number(m[1]),Number(m[2]),'self');
 if(/^extinguish fire on self$/.test(d))return {op:'extinguish',target:'self'};
 if(/^(?:end|clear) 1 slow\/root$/.test(d))return {op:'cleanse',ids:['slow','root'],target:'self'};
 // Earth/Air etc may specify a precise single elemental damaging strike.
 // Accept only the literal engine damage families, never necrotic/acid/
 // psychic/lightning, as those need distinct resistances and callbacks.
 if((m=/^\+(\d+)d(\d+) (fire|cold|acid|necrotic|radiant|psychic|lightning|thunder|force|poison|bludgeon(?:ing)?|slashing|piercing|impact|shrapnel|siege)(?: dmg| damage)?$/.exec(d))&&m[3]!=='siege')
  return {...dice('damage',Number(m[1]),Number(m[2])),damageType:m[3]};
 return null;
}
function throwsCompatible(ops){
 const pieces=ops.filter(o=>o.op==='throwItem');
 return !pieces.length||pieces.every(o=>o.source===pieces[0].source)&&new Set(pieces.map(o=>o.item).filter(Boolean)).size<=1;
}
function combineThrows(ops){
 const pieces=ops.filter(o=>o.op==='throwItem');if(!pieces.length)return ops;
 const combined={...pieces[0],item:pieces.find(o=>o.item)?.item,impact:pieces.flatMap(o=>o.impact??[]),
  return:pieces.some(o=>o.return),contactOnly:pieces.every(o=>o.contactOnly),
  rupture:pieces.some(o=>o.rupture)?{slow:pieces.some(o=>o.rupture?.slow),ignite:pieces.some(o=>o.rupture?.ignite),shatter:pieces.some(o=>o.rupture?.shatter),glassTile:pieces.some(o=>o.rupture?.glassTile),restore:pieces.some(o=>o.rupture?.restore)}:null,aimPart:pieces.some(o=>o.aimPart==='head')?'head':undefined,damageType:pieces.find(o=>o.damageType)?.damageType,ricochet:Math.max(0,...pieces.map(o=>o.ricochet??0)),
  amount:pieces.reduce((n,o)=>n+(o.amount??0),0),dice:null,bonusDice:pieces.flatMap(o=>o.dice?[o.dice]:[]),
  speed:Math.max(...pieces.map(o=>o.speed??8))};
 const travel=ops.filter(o=>o.onThrow);combined.impact.push(...travel.map(o=>({...o,contact:true})));
 const merged=ops.filter(o=>!pieces.includes(o)&&!travel.includes(o));merged.push(combined);return merged;
}
// A named intrinsic delivery can be required even when a purchased element
// supplies another actionable effect. Only the three authored intrinsic
// delivery kinds are accepted here, never arbitrary nested client actions.
// The purchased delivery of the same kind always wins.
const namedBaseKinds=new Set(['pull','damage','classProjectile']);
function expandNamedBaseActions(operations){
 const out=[...operations];
 for(const owner of operations){
  if(!Array.isArray(owner.baseActions))continue;
  for(const base of owner.baseActions){
   if(!base||!namedBaseKinds.has(base.op)||out.some(o=>o.op===base.op))continue;
   const area=base.op==='damage'&&base.target==='foes'&&
    (owner.cone===true&&base.radius==null||Number.isFinite(base.radius)&&base.radius>0&&base.radius<=6);
   if(base.target!=='foe'&&!area)continue;
   if(base.op==='pull'&&(!Number.isFinite(base.distance)||base.distance<=0||base.distance>3))continue;
   if(base.op!=='pull'&&(!Array.isArray(base.dice)||base.dice.length!==2||!base.dice.every(Number.isInteger)||base.dice.some(n=>n<1||n>100)))continue;
   out.push({...base,element:owner.element,intrinsic:true});
  }
 }
 return out;
}
export function subclassExecutable(ability,letters){
 const ls=canonicalSubclassLetters(letters);
 if(!ls||!ability)return false;
 const operations=expandNamedBaseActions(ls.flatMap(l=>subclassEffect(ability,l)??[]));
 if(!ls.every(l=>!!subclassEffect(ability,l))||!throwsCompatible(operations))return false;
 if(operations.some(o=>o.requiresOp&&!operations.some(x=>x.op===o.requiresOp||x.op+':'+x.action===o.requiresOp||x.base?.op===o.requiresOp)))return false;
 // Range/chain modifications require an actual effect, or the resulting
 // variant has no action to perform.
 if(!operations.some(o=>!['range','chain','tempo','areaModifier','channelMove'].includes(o.op))&&!operations.some(o=>o.base))return false;
 if(operations.some(o=>['healDamage','shieldDamage','healPerHit'].includes(o.op))&&!operations.some(o=>['damage','attack','classProjectile'].includes(o.op)||['damage','attack','classProjectile'].includes(o.base?.op)))return false;
 return true;
}
export function learnedSubclassAbility(p,id,letters=null,kind=null){
 const a=proceduralLearned(p).find(a=>a.id===id);
 if(!a||(kind&&a.kind!==kind))return null;
 const ls=canonicalSubclassLetters(letters??a.letters);
 return ls&&ls.every(l=>a.letters.includes(l))&&subclassExecutable(a,ls)?{...a,letters:ls}:null;
}
export function readySubclass(p,a){
 if(a.id===null){delete p.subclassReady;return {ok:true,message:'Class spell cleared.'};}
 const def=learnedSubclassAbility(p,a.id,a.letters,'spell');
 if(!def)return {ok:false,message:'Learn and implement all selected elements before readying this spell.'};
 delete p.readySpell;p.subclassReady={id:def.id,letters:def.letters};p.elementalMode=true;
 return {ok:true,message:def.name+' readied.'};
}
export function subclassCastPlan(p,id,letters,kind){
 const a=learnedSubclassAbility(p,id,letters,kind);
 if(!a)return null;
 let ops=expandNamedBaseActions(a.letters.flatMap(l=>[subclassEffect(a,l)].flat().map(o=>({...o,element:l}))));
 if(!ops.some(o=>!['range','chain','tempo','areaModifier','channelMove'].includes(o.op))){const o=ops.find(o=>o.base);if(o)ops.push({...o.base,element:o.element});}
 // A delayed Caltrop reaction carries only actually purchased modes;
 // the glass is spread once when a real funded hostile dash occurs.
 const caltrop=a.id==='cls-the-glassblower-08'&&ops.find(o=>o.op==='caltropReaction');
 if(caltrop){
  const selected=ops.filter(o=>o!==caltrop&&o.op==='world'&&['trapPlace','trapAllyPass'].includes(o.action));
  caltrop.radius=selected.some(o=>o.element==='E')?3:1;
  caltrop.damageDice=selected.find(o=>o.element==='F')?.stepDice??null;
  caltrop.allyPass=selected.some(o=>o.element==='W');
  ops=ops.filter(o=>!selected.includes(o));
 }
 // Meltdown's selected 360-degree weapon delivery owns the other
 // selected offensive effects; nothing fires before a physical contact.
 const circle=a.id==='cls-kiln-breaker-10'&&ops.find(o=>o.op==='attack'&&o.fullCircle);
 if(circle){
  const contact=ops.filter(o=>o!==circle&&['gearDamage','damage'].includes(o.op));
  circle.impact=[...(circle.impact??[]),...contact.map(o=>({...o,target:'foe'}))];
  ops=ops.filter(o=>!contact.includes(o));
 }
 const depend=ops.filter(o=>['healDamage','shieldDamage','healPerHit'].includes(o.op));
 if(depend.length&&!ops.some(o=>o.op==='damage')){
  let delivery=ops.find(o=>['attack','classProjectile'].includes(o.op));
  if(!delivery){const via=ops.find(o=>['attack','classProjectile','damage'].includes(o.base?.op));if(via){delivery={...via.base,element:via.element};ops.push(delivery);}}
  if(delivery&&delivery.op!=='damage'){
   delivery.impact=[...(delivery.impact??[]),...depend.map(o=>({...o,target:'self'}))];
   ops=ops.filter(o=>!depend.includes(o));
  }
 }
 ops=combineThrows(ops);
 const propSwings=ops.filter(o=>o.op==='propSwing');
 if(propSwings.length){
  if(new Set(propSwings.map(o=>o.item)).size!==1)return null;
  const swing={...propSwings[0],reach:Math.max(...propSwings.map(o=>o.reach)),fast:propSwings.some(o=>o.fast),agile:propSwings.some(o=>o.agile),breakProof:propSwings.some(o=>o.breakProof),critical:propSwings.some(o=>o.critical),critDice:propSwings.find(o=>o.critDice)?.critDice,effects:propSwings.flatMap(o=>o.effects??[])};
  ops=ops.filter(o=>o.op!=='propSwing');
  if(swing.item==='classSealGavel'){const wave=ops.find(o=>o.op==='push'&&o.target==='foes');if(wave){swing.effects.push({...wave,op:'gavelWave',range:3});ops=ops.filter(o=>o!==wave);}}
  ops.push(swing);
 }

 const projectile=ops.find(o=>o.op==='classProjectile'),onProjectile=ops.filter(o=>o.onProjectile&&o!==projectile);
 if(projectile&&onProjectile.length){projectile.impact=[...(projectile.impact??[]),...onProjectile.map(o=>({...o,contact:true}))];ops=ops.filter(o=>!onProjectile.includes(o));}
 for(const m of ops.filter(o=>o.op==='areaModifier'))for(const o of ops)if(o.op===m.targetOp&&(!m.action||o.action===m.action)){const k=m.field==='shatterRadius'?'shatterRadius':'radius';o[k]=Math.max(.25,Math.min(12,(o[k]??(k==='shatterRadius'?2:1))*(m.factor??1)+(m.bonusRadius??0)));}
 let distance=2.5;
 for(const o of ops)if(o.op==='range')distance=o.bonus?distance+o.distance:o.distance;
 if(propSwings.length)distance=Math.max(...propSwings.map(o=>o.reach),...ops.filter(o=>o.op==='range').map(o=>o.distance));
 const targets=Math.max(1,...ops.filter(o=>o.op==='chain').map(o=>o.amount));
 const range=Math.min(26,Math.max(distance,...ops.map(o=>Math.max(o.radius??0,o.op==='throwItem'||o.op==='recallItem'?o.distance??0:0))));
 const cone=ops.some(o=>o.cone);
 const tempo=Math.max(.25,Math.min(1,...ops.filter(o=>o.op==='tempo').map(o=>o.factor??.5)));
 return {ability:a,ops,range,targets,cone,tempo,cost:8+a.letters.length*3,cooldown:(12+a.letters.length*3)*tempo};
}
