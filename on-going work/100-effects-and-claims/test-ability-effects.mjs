import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const file=(folder,id)=>import(pathToFileURL(resolve(folder,id+'.mjs')));
for(const root of process.argv.slice(2)){
 const {createRealm,applyRealm,advanceRealm,setRealmFacing}=await file(root,'sim');
 const {SPECIAL_TREES}=await file(root,'special-tree');
 const {STATS,REALM_SPELLS,WEAPONS}=await file(root,'rules');
 const {ABILITY_FX,drawAbilityFx,spellProjectileInk}=await file(root,'ability-fx');
 function state(){
  const s=createRealm(6159,6),p=s.players[2];
  s.options={hunger:0,thirst:0,worldEvents:0,hazards:0,visitorRate:0};
  for(let y=-10;y<=10;y++)for(let x=-10;x<=10;x++){s.earth[x+','+y]=0;s.nodes[x+','+y]={kind:'clear'};}
  p.hp=45;p.stamina=90;p.mana=100;setRealmFacing(p,[1,0]);
  s.foes.foe={id:'foe',x:p.x+.8,y:p.y,creature:'Goblin',hp:500,maxHp:500,stamina:100,tier:1,buffs:{},pack:{},quality:{},nextHit:0};
  return {s,p,act:(action,extra={})=>applyRealm(s,2,{action,...extra})};
 }
 const actives=Object.values(SPECIAL_TREES).flat().filter(n=>n.cooldown);
 assert.equal(actives.length,21);
 const verified=[];
 function expectVisual(s,key){
  const picked=s.fx.find(f=>f.k==='abilityVisual'&&f.visual===key);
  assert(picked,'accepted cast emitted '+key);
  assert.equal(picked.sound,false,'visual does not play duplicate impact sounds');
  assert(Number.isSafeInteger(picked.impactId)&&Number.isFinite(picked.t)&&Number.isFinite(picked.tx));
  verified.push(picked);
  return picked;
 }
 for(const n of actives){
  const {s,p,act}=state();
  p.stats[n.stat]=40;
  for(const id of [n.stat+'-1',n.stat+'-4',n.stat+'-7',n.id])assert(act('specialLearn',{id}).ok,id);
  assert(act('specialMove',{id:n.id}).ok,n.name);
  const row=expectVisual(s,n.effect);
  if(['mark','break','pin'].includes(n.effect)){
   assert.equal(row.x,s.foes.foe.x);
   assert.equal(row.tx,p.x);
  }else assert.equal(row.x,p.x);
  const before=s.impactSerial;
  assert(!act('specialMove',{id:n.id}).ok);assert.equal(s.impactSerial,before,'no visual for rejected recast');
 }
 for(const stat of Object.keys(STATS)){
  const {s,p,act}=state();
  p.stats[stat]=4;
  const r=act('ability',{stat});assert(r.ok,stat+': '+r.message);
  if(stat==='strength'){
   assert(!s.fx.some(f=>f.visual===stat),'Mighty Blow highlights the real contact, not the wind-up');
   for(let i=0;i<12&&!s.fx.some(f=>f.visual===stat);i++)advanceRealm(s,.025,[2]);
  }
  expectVisual(s,stat);
 }
 for(const spell of ['heal','shield',...Object.keys(REALM_SPELLS)]){
  const {s,p,act}=state();
  p.weapon='wand';p.pack.wand=1;p.learnedSpells=Object.keys(REALM_SPELLS);
  assert(act('spell',{spell}).ok,spell);
  expectVisual(s,'spell:'+spell);
  if(Object.hasOwn(REALM_SPELLS,spell)){
   assert.equal(p.combat.w.spellVisual,spell);
   for(let i=0;i<40&&!s.fx.some(f=>f.visual==='impact:'+spell);i++)advanceRealm(s,.035,[2]);
   expectVisual(s,'impact:'+spell);
   assert(s.fx.some(f=>f.k==='trace'&&f.spellVisual===spell),'palette survives an interpolated terminal trace');
  }
 }
 for(const [weapon,w] of Object.entries(WEAPONS)){
  if(w.line!=='magic')continue;
  const {s,p,act}=state();p.weapon=weapon;p.pack[weapon]=1;
  assert(act('attack').ok,weapon);
  expectVisual(s,'spell:'+weapon);
 }
 assert.notDeepEqual(spellProjectileInk('ember'),spellProjectileInk('lance'));
 {
  const {s,p,act}=state();p.weapon='wand';p.pack.wand=1;p.mana=0;
  assert(!act('spell',{spell:'heal'}).ok);assert(!s.fx.some(f=>f.k==='abilityVisual'));
 }
 const base={x:0,y:0,tx:0,ty:0,t:10,impactId:73};
 for(const [key,recipe] of Object.entries(ABILITY_FX)){
  const row={...base,visual:key};
  let segments=0,dots=0,saves=0;const queue=[];
  const ctx={save(){saves++},restore(){saves--},beginPath(){},moveTo(x,y){queue.push([x,y]);},lineTo(x,y){queue.push([x,y]);segments++;},stroke(){},closePath(){},arc(x,y,r){queue.push([x,y,r]);dots++},fill(){}};
  const camera=(x,y,h)=>({x:x*21-y*6,y:y*14-h*10,pixelScale:20});
  assert(drawAbilityFx(ctx,row,10+recipe[4]*.45,camera,()=>true,{low:true,scale:20}),key);
  assert(segments>0||dots>0,key+' sent drawable geometry');
  assert(segments+dots<220,key+' is bounded even at low detail');
  assert(queue.flat().every(Number.isFinite),key+' emits finite projected coordinates');
  assert.equal(saves,0);
  assert(!drawAbilityFx(ctx,row,11.5,camera,()=>true),'expired effect is culled');
  assert(!drawAbilityFx(ctx,row,10.01,camera,()=>false),'unseen source is culled');
 }
 assert(verified.length>=35);
 console.log(root+': confirmed visual presets for seven classic skills, 21 SPECIAL capstones, all currently available spells and magic implements; validated render geometry, timing, rejection, and bounds.');
}
