import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]??'docs/realms'),load=p=>import(pathToFileURL(resolve(root,p+'.mjs')));
const {createRealm,realmGuest,enableDirector,enableRetribution,enableDynasty,advanceRestingRealm,applyRealm,
 canStartFreshAfterBleedout,dynastyFallSnapshots,realmHeirs,RESCUE_SECONDS}=await load('sim');
const {setRealmOptions,terrain,waterTile}=await load('world');
const look={hair:'braid',head:'round',body:'athletic',height:180,gender:'female',skin:'bronze'};
function fixture(){
 const s=createRealm(404,6);s.localDialogue=true;const d=enableDirector(s,{combat:true});enableRetribution(s);enableDynasty(s);
 for(const k of ['lastSurvey','nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','nextEvolution'])d[k]=1e6;
 s.buildings={};s.waterCycle=null;const p=s.players[2],guest=s.players[3]=realmGuest(s,3);
 Object.assign(p,{x:8.5,y:5.5,hp:.001,food:0,water:100,xp:440,stats:{...p.stats,strength:10},pack:{gold:420},quests:{test:{state:'active'}},nextRefresh:1e10});
 Object.assign(guest,{hp:100,food:100,water:100,pack:{gold:66},nextRefresh:1e10});
 assert(setRealmOptions(s,{hazards:0,worldEvents:0,townGrowth:0,weatherIntensity:0,visitorRate:0,voxelDynamics:0}).ok);
 s.buildings.test={id:'test',type:'flag',flag:'test',owner:2,x:12,y:12,hp:100,stock:{wood:19},queue:[],qualities:{}};
 return {s,p,guest};
}
{
 const {s,p,guest}=fixture(),talent=p.talentSeed;
 const tick=(wall)=>advanceRestingRealm(s,wall,[2,3]);
 tick(.2);assert(p.rescue?.state==='downed');assert(!applyRealm(s,2,{action:'succession',choice:'new'}).ok);
 tick(RESCUE_SECONDS+.2);
 assert.equal(p.deathCause,'bled out');assert(p.runEnded&&canStartFreshAfterBleedout(s,p));
 const foot=structuredClone(s.buildings.test),snap=dynastyFallSnapshots(s)[2],oldTime=s.time;
 assert(snap?.players[2].runEnded);assert.equal(snap.players[2].pack.gold,420);
 assert(!applyRealm(s,2,{action:'succession',choice:'new',appearance:{hair:'not allowed'}}).ok);
 assert(!applyRealm(s,3,{action:'succession',choice:'new',appearance:look}).ok,'other living player cannot be replaced');
 const q=applyRealm(s,2,{action:'succession',choice:'new',appearance:look});
 assert(q.ok,q.message);
 const hero=s.players[2];assert.equal(hero.role,p.role);assert.equal(hero.life,(p.life??0)+1);assert(hero.hp>0&&!hero.runEnded&&!hero.rescue);
 assert.equal(hero.xp,0);assert.equal(hero.stats.strength,1);assert.deepEqual(hero.appearance,look);assert.notDeepEqual(hero.talentSeed,talent);
 assert(!hero.pack.gold);assert.equal(hero.pack.quarterstaff,1);assert.deepEqual(hero.quests,{});
 assert(!waterTile(terrain(s,Math.floor(hero.x),Math.floor(hero.y))));
 assert.deepEqual(s.buildings.test,foot);assert.equal(s.time,oldTime);assert.equal(s.players[3],guest);assert.equal(guest.pack.gold,66);
 assert(s.lineages['p2@0']&&!s.lineages['p2@0'].alive&&s.lineages['p2@1'].alive);
 assert(snap.players[2].runEnded&&snap.players[2].hp===0&&snap.players[2].xp===440);
 tick(.2);assert(s.time>oldTime);
 assert(!applyRealm(s,2,{action:'succession',choice:'new'}).ok,'repeat is rejected once the new hero is alive');
}
{
 const {s,p}=fixture();Object.assign(p,{hp:0,deathCause:'old age'});
 advanceRestingRealm(s,.2,[3]);assert(p.runEnded);assert(!canStartFreshAfterBleedout(s,p));
 assert(!applyRealm(s,2,{action:'succession',choice:'new'}).ok);
}
{
 const {s,p}=fixture();p.hp=0;p.deathCause='bled out';
 s.people.heir={id:'heir',name:'Heir',x:8,y:8,hp:99,parents:['p2@0'],ageOrigin:-19,pack:{},quality:{},stats:{}};
 assert.equal(realmHeirs(s,p)[0]?.id,'heir');assert(!canStartFreshAfterBleedout(s,p));
 assert(!applyRealm(s,2,{action:'succession',choice:'new'}).ok);
 assert(applyRealm(s,2,{action:'succession',choice:'heir',id:'heir'}).ok);
 assert.equal(s.players[2].name,'Heir');
}
console.log('PASS: no-heir bleed-out, fresh appearance and starter stats, same realm and peers, immutable prior life, and unchanged heir / old-age rules.');
