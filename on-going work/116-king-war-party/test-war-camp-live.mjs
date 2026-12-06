import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=n=>import(pathToFileURL(resolve(process.argv[2],n+'.mjs')));
const {createRealm,enableDirector,enableWarPlanning,applyRealm,advanceRealm}=await load('sim');
const {terrain,wetPlacementFootprint,groundHeight,cellKey,setRealmOptions,distance,wallBlocks}=await load('world');
const {warCampStation,inspectWarSiegePlacement}=await load('war-camp');
let s=createRealm(80809,3);const d=enableDirector(s,{combat:true});enableWarPlanning(s);
setRealmOptions(s,{hazards:0,worldEvents:0,weatherIntensity:0,hunger:0,thirst:0,visitorRate:0,expeditions:0,townGrowth:0,raidFrequency:0,npcSpeed:2.0});
s.people={};s.buildings={};s.claims={};s.walls={};s.roads={};s.roadJobs={};s.nodes={};s.foes={};s.drops={};s.director.towns={};s.tileEarth={};s.localDialogue=true;
d.lastSurvey=1e9;d.nextEvent=1e9;
const point=[];
for(let y=-384;y<384&&!point.length;y+=25)for(let x=-384;x<384&&!point.length;x+=25){
 if(!wetPlacementFootprint(s,x,y,14)&&!Array.from({length:27},(_,i)=>i-13).some(i=>Array.from({length:27},(_,j)=>j-13).some(j=>terrain(s,x+i,y+j)==='peak')))point.push(x,y);
}
const [cx,cy]=point;
for(let y=cy-25;y<=cy+25;y++)for(let x=cx-25;x<=cx+25;x++){
 s.nodes[cellKey(x,y)]={kind:'clear'};s.tileEarth[cellKey(x,y)]=(1-groundHeight(s,x+.5,y+.5))*10;
}
s.mapRevision++;
const p=s.players[2];Object.assign(p,{x:cx,y:cy,hp:100,inside:null,rest:null,pack:{wood:100,ore:10,fiber:40,stone:24,furn_yard_warRam:1},nextRefresh:1e8});
const flag={id:'banner',type:'flag',hp:100,x:cx-19,y:cy,owner:p.role,radius:.72,flag:'banner'};
const yard={id:'yard',type:'trapperYard',hp:100,flag:flag.id,x:cx-17,y:cy,radius:1.17,owner:p.role,door:{hp:40,open:true,locked:false}};
s.buildings[flag.id]=flag;s.buildings[yard.id]=yard;
const depot=s.buildings.depot={id:'depot',type:'store',hp:100,flag:flag.id,x:cx-15,y:cy+4,radius:1.18,owner:p.role,
 stock:{ore:3},qualities:{},queue:[],door:{hp:40,open:true,locked:false}};
const workers=Array.from({length:4},(_,i)=>({id:'npc'+i,name:'Trapper '+i,x:cx-3+i,y:cy+2,hp:100,pack:{},settled:true,flag:flag.id,mealUntil:10000}));
for(const n of workers){s.people[n.id]=n;Object.assign(p,{x:yard.x,y:yard.y,inside:yard.id});
 const auth=applyRealm(s,2,{action:'recruit',id:yard.id,person:n.id});assert(auth.ok,auth.message);}
Object.assign(p,{x:cx,y:cy,inside:null});
s.nodes[cellKey(cx,cy)]={kind:'tree',cap:1,amount:1};
const made=applyRealm(s,2,{action:'warCampSetup'});assert(made.ok,made.message);
for(const [item,quantity] of Object.entries({wood:95,fiber:30,stone:20})){
 const result=applyRealm(s,2,{action:'warCampSupply',item,quantity});assert(result.ok,result.message);
}
let camp=s.warCamps[2];assert(camp.projects.length>28);
const dirt=cellKey(cx,cy);
for(let i=0;i<37;i++)advanceRealm(s,.2,[]);
assert(camp.projects.some(q=>q.worker||q.work>0),'actual workers move to and work on construction');
assert(camp.projects.some(q=>q.progress!=='built'),'camp remains unfinished early');
s=JSON.parse(JSON.stringify(s));camp=s.warCamps[2];
const hands=Object.values(s.people);
let previous=Object.fromEntries(hands.map(n=>[n.id,{x:n.x,y:n.y}])), max=0, moved=0;
for(let i=0;i<1100&&camp.status!=='ready';i++){
 advanceRealm(s,.2,[]);
 for(const n of hands){
  const gap=distance(n,previous[n.id]);max=Math.max(max,gap);moved+=gap;previous[n.id]={x:n.x,y:n.y};
 }
}
assert.equal(camp.status,'ready',JSON.stringify(camp.projects.filter(q=>q.progress!=='built')));
assert.equal(s.buildings.depot.stock.ore,2,'one genuine ore was carried from the home storehouse to the Muster bell project');
assert.equal(s.players[2].pack.ore,10,'no withdrawal from the king’s inventory without permission');
assert.equal(s.nodes[dirt].kind,'clear','the normal harvest implementation felled and uprooted the tree');
assert(moved>40&&max<3,'normal navigation moved the Trappers without sent-to-site jumps');
assert.equal(Object.values(camp.gates).filter(g=>g.built&&!wallBlocks(s,g.x,g.y)).length,4);
const hero=s.players[2];Object.assign(hero,{...camp.table,inside:camp.command.id});
assert(warCampStation(s,hero,'table'));
Object.assign(hero,{...camp.bell,inside:null});assert(warCampStation(s,hero,'bell'));
const lot=Array.from({length:32},(_,i)=>{const a=i*Math.PI/16;return {x:cx+Math.cos(a)*4.6,y:cy+Math.sin(a)*4.6};})
 .find(q=>inspectWarSiegePlacement(s,{...hero,x:q.x,y:q.y},{...q,item:'furn_yard_warRam'}).ok);
assert(lot,'a free machine site inside the camp');
Object.assign(hero,lot);
const kit=applyRealm(s,2,{action:'furniturePlace',...lot,item:'furn_yard_warRam'});
assert(kit.ok,kit.message);
const machine=Object.values(s.warSiege)[0];
assert.equal(machine.progress,0);
for(let i=0;i<300&&machine.progress<machine.labor;i++)advanceRealm(s,.2,[]);
assert.equal(machine.progress,machine.labor,'real Trappers assemble the labor-only machine');
assert(machine.crew.length>=machine.needCrew);
console.log('PASS: native recruitment and camp orders, real harvesting, resupply errands and labor with save/reload, movement, four passable gates, command facilities, siege placement and crew assembly.');
