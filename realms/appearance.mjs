// Cosmetic identity is kept separate from inventory, equipment, hitboxes,
// and statistics. Only this small fixed schema is accepted from clients.
function appearanceChoices(rows){
 return Object.freeze(rows.map(([id,label,color])=>Object.freeze(color?{id,label,color}:{id,label})));
}
// Legacy procedural looks must not change when the creator catalog expands.
const legacyHumanAppearanceOptions=Object.freeze({
 hair:appearanceChoices([
  ['bald','Shaved'],['cropped','Close crop'],['sidepart','Side part'],['swept','Swept back'],
  ['braid','Braided'],['bun','Bun'],['ponytail','Ponytail'],['shoulder','Shoulder length'],
  ['curly','Curls'],['locks','Locs'],['undercut','Undercut'],['crest','Raised crest']
 ]),
 head:appearanceChoices([['oval','Oval'],['round','Round'],['square','Square'],['long','Long'],['heart','Heart'],['angular','Angular']]),
 body:appearanceChoices([['slight','Slight'],['slim','Slim'],['balanced','Balanced'],['athletic','Athletic'],['broad','Broad'],['stout','Stout']]),
 height:appearanceChoices(Array.from({length:13},(_,i)=>[145+i*5,(145+i*5)+' cm'])),
 gender:appearanceChoices([['female','Female'],['male','Male']]),
 beard:appearanceChoices([['none','Clean-shaven'],['stubble','Stubble'],['mustache','Mustache'],['goatee','Goatee'],['short','Short beard'],['full','Full beard'],['braided','Braided beard']]),
 skin:appearanceChoices([
  ['porcelain','Porcelain','#edc5ae'],['fair','Fair','#e1ad8f'],['peach','Peach','#d39a75'],
  ['olive','Olive','#bc8b62'],['golden','Golden','#b37850'],['warm','Warm brown','#9a6246'],
  ['bronze','Bronze','#85533e'],['umber','Umber','#714433'],['deep','Deep brown','#57352c'],['ebony','Ebony','#422c29']
 ])
});
const extraAppearance=(field,rows)=>Object.freeze([...legacyHumanAppearanceOptions[field],...appearanceChoices(rows)]);
export const HUMAN_APPEARANCE_OPTIONS=Object.freeze({
 hair:extraAppearance('hair',[
  ['twin-braids','Twin braids'],['crown-braid','Crown braid'],['shag','Layered shag'],['bob','Chin-length bob'],
  ['long-waves','Long waves'],['topknot','High topknot']
 ]),
 head:extraAppearance('head',[['diamond','Diamond'],['pear','Pear'],['soft-square','Soft square'],['narrow','Narrow']]),
 body:extraAppearance('body',[['willowy','Willowy'],['compact','Compact'],['stocky','Stocky'],['heavyset','Heavyset']]),
 height:appearanceChoices(Array.from({length:29},(_,i)=>{
  const height=140+5*Math.floor(i/2)+(i%2?2:0);
  return [height,height+' cm'];
 })),
 gender:extraAppearance('gender',[['nonbinary-feminine','Nonbinary (feminine body)'],['nonbinary-masculine','Nonbinary (masculine body)']]),
 beard:extraAppearance('beard',[['handlebar','Handlebar'],['chinstrap','Chinstrap'],['forked','Forked beard'],
  ['muttonchops','Mutton chops'],['squared','Square-cut beard']]),
 skin:extraAppearance('skin',[['rose','Light rose','#e5b49d'],['beige','Sand beige','#c9987c'],['honey','Honey','#bd905d'],
  ['copper','Copper','#965541'],['redwood','Redwood','#6d3c35'],['midnight','Midnight brown','#382522']]),
 hairColor:appearanceChoices([
  ['natural','Natural'],['ink','Blue-black','#1e2026'],['ash-brown','Ash brown','#5e4b42'],['chestnut','Chestnut','#764333'],
  ['copper','Copper red','#a24932'],['honey','Honey blond','#bf8f50'],['flax','Flax blond','#d9be8d'],
  ['silver','Silver','#afadb2'],['white','White','#e0d9c9']
 ]),
 eyes:appearanceChoices([
  ['natural','Natural'],['brown','Brown','#62412e'],['amber','Amber','#a97334'],['hazel','Hazel','#887946'],
  ['green','Green','#638258'],['blue','Blue','#547b95'],['gray','Gray','#858f97'],['violet','Violet','#79618e']
 ])
});
export const DEFAULT_HUMAN_APPEARANCE=Object.freeze({hair:'sidepart',head:'oval',body:'balanced',height:175,gender:'female',skin:'fair'});
export const WAYFARER_WARDROBE_OPTIONS=Object.freeze({
 tunic:appearanceChoices([['olive','Olive field tunic'],['indigo','Indigo travel tunic']]),
 belt:appearanceChoices([['brass','Brass-buckle belt'],['iron','Iron-buckle belt'],['none','No belt']]),
 trousers:appearanceChoices([['walnut','Walnut trousers'],['charcoal','Charcoal trousers']]),
 boots:appearanceChoices([['saddle','Saddle-leather boots'],['black','Black-leather boots']])
});
export function humanBodyPresentation(gender){
 if(gender==='female'||gender==='nonbinary-feminine')return 'female';
 if(gender==='male'||gender==='nonbinary-masculine')return 'male';
 return null;
}
export const humanGenderLabel=gender=>gender?.startsWith?.('nonbinary-')?'Nonbinary':gender;
const appearanceGroups={...HUMAN_APPEARANCE_OPTIONS,...WAYFARER_WARDROBE_OPTIONS};
const appearanceFields=Object.keys(appearanceGroups);
const optionalAppearanceFields=new Set(['beard','hairColor','eyes',...Object.keys(WAYFARER_WARDROBE_OPTIONS)]);
const appearanceIndex=Object.fromEntries(appearanceFields.map(field=>[field,new Map(appearanceGroups[field].map(o=>[o.id,o]))]));
export function validateHumanAppearance(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!Object.hasOwn(appearanceIndex,k)))return null;
 const out={};
 for(const key of appearanceFields){
  if(optionalAppearanceFields.has(key)&&!Object.hasOwn(value,key))continue; // Preserve old heroes without inventing new choices.
  if(!Object.hasOwn(value,key)||!appearanceIndex[key].has(value[key]))return null;
  out[key]=value[key];
 }
 if(out.beard&&out.beard!=='none'&&humanBodyPresentation(out.gender)!=='male')return null;
 return out;
}
function appearanceHash(id){
 let h=2166136261;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;
}
const lookId=(actor)=>actor.familyIdentity??(actor.role?actor.id+'@'+(actor.life??0):actor.id)??actor.name??'Wayfarer';
// Render-only, stable across snapshots and resumes. No save field, stat or UI entry.
export function adultClothedProfile(actor,look,seed=0){
 if(humanBodyPresentation(look?.gender)!=='female'||actor.child||Number.isFinite(actor.age)&&actor.age<18)return null;
 const n=appearanceHash(lookId(actor)+'/'+seed+'/clothing-fit');
 const amount=.030+((n>>>5)&255)/255*.029;
 const bias=.034+((n>>>18)&31)/31*.034;
 return n&1?[amount*(1+bias),amount*(1-bias)]:[amount*(1-bias),amount*(1+bias)];
}
const appearanceMemo=new WeakMap();
export function humanAppearance(actor,seed=0){
 if(!actor||typeof actor!=='object')return DEFAULT_HUMAN_APPEARANCE;
 const id=lookId(actor);
 const stored=actor.appearance,gender=actor.gender;
 const prior=appearanceMemo.get(actor);
 if(prior&&prior.seed===seed&&prior.id===id&&prior.source===stored&&prior.gender===gender)return prior.value;
 let value=validateHumanAppearance(stored);
 if(!value){
  const sex=humanBodyPresentation(gender)??((appearanceHash(id)^(seed>>>0))&1?'female':'male');
  value={};for(const [key,group] of Object.entries(legacyHumanAppearanceOptions)){
   const h=appearanceHash(id+'/'+seed+'/'+sex+'/'+key),mix=(Math.imul(h^(h>>>16),0x45d9f3b)>>>0);
   value[key]=key==='gender'?(appearanceIndex.gender.has(gender)?gender:sex):key==='beard'&&sex!=='male'?'none':group[mix%group.length].id;
  }
 }
 value=Object.freeze(value);
 appearanceMemo.set(actor,{seed,id,source:stored,gender,value});
 return value;
}
const appearanceBodies=Object.freeze({slight:[.86,.84],slim:[.92,.83],balanced:[1,1],athletic:[1.13,.94],
 broad:[1.23,1.08],stout:[1.10,1.28],willowy:[.81,.74],compact:[.99,.90],stocky:[1.28,1.19],heavyset:[1.17,1.40]});
const appearanceFaces=Object.freeze({oval:1,round:1.09,square:1.05,long:.90,heart:.96,angular:1.01,diamond:.96,pear:1.03,'soft-square':1.08,narrow:.85});
const appearanceHairShades=['#211b19','#30201b','#463128','#56392b','#6b4a30','#7d5736','#975f39','#ae7443','#bc8b58'];
export function appearancePalette(value){
 const index=appearanceIndex.skin.get(value?.skin)??appearanceIndex.skin.get(DEFAULT_HUMAN_APPEARANCE.skin);
 const skin=index.color,mode=appearanceIndex.hair.has(value?.hair)?value.hair:DEFAULT_HUMAN_APPEARANCE.hair;
 const hair=appearanceIndex.hairColor.get(value?.hairColor)?.color??appearanceHairShades[appearanceHash(mode+'/'+index.id)%appearanceHairShades.length];
 const eyes=appearanceIndex.eyes.get(value?.eyes)?.color??null;
 const [shoulder,waist]=Object.hasOwn(appearanceBodies,value?.body)?appearanceBodies[value.body]:appearanceBodies.balanced;
 const face=Object.hasOwn(appearanceFaces,value?.head)?appearanceFaces[value.head]:1;
 const height=appearanceIndex.height.has(value?.height)?value.height/175:1;
 return {skin,hair,eyes,height,shoulder,waist,face,presentation:humanBodyPresentation(value?.gender)};
}
