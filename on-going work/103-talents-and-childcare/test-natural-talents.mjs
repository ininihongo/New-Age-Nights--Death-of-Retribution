import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=id=>import(pathToFileURL(resolve(process.argv[2],id+'.mjs')));
const {createRealm,realmGuest,applyRealm,sealRealmTalents}=await load('sim');
const {naturalTalentSeed,naturalTalents,talentFactor,signatureValues,specialDescription,specialNode,specialBuff,specialBranch,validNaturalTalent}=await load('special-tree');
const {renderSpecialTree}=await load('special-panel');
const {unlockedMoves}=await load('hud-ui');
const s=createRealm(41281,6),a=s.players[2],fresh=realmGuest(s,3);
assert.notEqual(a.talentSeed,fresh.talentSeed);
assert.equal(a.talentSeed,createRealm(41281,6).players[2].talentSeed);
assert.notEqual(a.talentSeed,createRealm(41282,6).players[2].talentSeed);
assert.equal(a.talentSeed,naturalTalentSeed(s.seed,'p2@0'));
assert(!sealRealmTalents(s),'fresh realms never rescan actor collections for talents');
const spread=new Set();
for(let i=0;i<350;i++){
 const p={talentSeed:naturalTalentSeed(310,i)},v=Object.values(naturalTalents(p));
 assert(validNaturalTalent(p.talentSeed));
 assert.equal(v.filter(x=>x>0).length,2);assert.equal(v.filter(x=>x<0).length,2);
 assert(v.every(x=>Number.isInteger(x)&&Math.abs(x)<=25));
 assert(Math.max(...v)>=6&&Math.max(...v)===-Math.min(...v),'one prevalence governs both strongest affinities');
 spread.add(v.join(','));
}
assert(spread.size>120,'prevalence, secondary affinities and signs vary across lives');
const kept=a.talentSeed;s.people.old={id:'old'};s.foes.oldWolf={id:'oldWolf'};delete s.naturalTalentsVersion;
assert(sealRealmTalents(s));assert.equal(a.talentSeed,kept);
assert.equal(s.people.old.talentSeed,naturalTalentSeed(s.seed,'old'));
assert(validNaturalTalent(s.foes.oldWolf.talentSeed));
const loaded=structuredClone(s);assert(!sealRealmTalents(loaded));
assert.equal(loaded.people.old.talentSeed,s.people.old.talentSeed);
assert.deepEqual(naturalTalents(loaded.players[2]),naturalTalents(a));
assert.equal(realmGuest(createRealm(88,6),4,loaded.players[2],null,s.seed).talentSeed,kept,'new seat does not reroll transferred hero');
const target=createRealm(31,6),legacy={id:'p2',role:2,life:2};
assert.equal(realmGuest(target,4,legacy,null,127).talentSeed,naturalTalentSeed(127,'p2@2'));

const seek=(stat,sign)=>{for(let i=0;i<10000;i++){const n=naturalTalentSeed(i,'test');if(Math.sign(talentFactor({talentSeed:n},stat)-1)===sign)return n;}};
for(const sign of [-1,1]){
 const p=target.players[2];
 p.talentSeed=seek('endurance',sign);p.stats.endurance=90;p.specialPicks=['endurance-1','endurance-4','endurance-7','endurance-10'];p.specialSlots=['endurance-10'];p.cooldowns={};p.hp=20;p.stamina=10;
 const mult=talentFactor(p,'endurance'),bonus=specialBuff(p,'sprintEffort'),move=specialNode('endurance-10'),active=signatureValues(p,move);
 assert.equal(bonus,.06*mult);assert.equal(Math.sign(bonus-.06),sign);
 assert.equal(specialBranch(p,'endurance').bank,14);
 const content=renderSpecialTree(p,'endurance');
 assert(content.includes(sign===1?'Natural talent: +':'Natural talent: -'));
 assert(content.includes(specialDescription(p,move)));
 assert.equal(unlockedMoves(p,target.time).find(o=>o.id===move.id).description,specialDescription(p,move));
 const result=applyRealm(target,2,{action:'specialMove',id:move.id});
 assert(result.ok,result.message);assert(Math.abs(p.hp-(20+active.heal))<1e-9);assert(Math.abs(p.stamina-(10+active.stamina))<1e-9);
 assert.equal(p.cooldowns[move.id],target.time+move.cooldown,'no natural cooldown changes');
}
const sight={talentSeed:seek('perception',1)};
assert.match(specialDescription(sight,specialNode('perception-1')),/Reveal 1\.\d+ extra tiles/);
assert.equal(specialBuff({},'melee'),0);
const next=createRealm(42,6).players[2];
assert.equal(talentFactor(next,'constructor'),1);
console.log('PASS natural talents: diverse immutable life rolls, old-save migration, transfer stability, actual passive/signature scaling, truthful UI and unchanged unlocks.');
