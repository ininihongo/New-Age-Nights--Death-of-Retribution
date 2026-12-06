import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=name=>import(pathToFileURL(resolve(process.argv[2],name)));
const {createRealm,enableDirector}=await load('sim.mjs');
const {enableOceanCycle,advanceOceanCycle}=await load('hydrology.mjs');
const {marineWaterAt,realmClimate,setRealmOptions}=await load('world.mjs');
const sum=o=>Object.values(o??{}).reduce((a,b)=>a+b,0);
const make=amount=>{
 const s=createRealm(123,3);enableDirector(s);enableOceanCycle(s);
 assert(setRealmOptions(s,{rainfall:amount,weatherIntensity:1}).ok);
 return s;
};
const pulse=(s,c,steps,active=[2])=>{
 for(let i=0;i<steps;i++){s.time=s.waterCycle.next;advanceOceanCycle(s,active,c);}
};
const mass=s=>sum(s.waterFeeds)+sum(s.voxelWater)+sum(s.snowWater)+Object.values(s.waterCycle.regions).reduce((n,r)=>n+r.cloud+r.vapor.reduce((v,p)=>v+p.units,0),0);
const check=s=>assert.equal(mass(s),s.waterCycle.taken-s.waterCycle.returned);
const measure=(rain,snow=0,hail=0,amount=1)=>{
 const s=make(amount),c={rain,snow,hail,temperature:snow?-2:8};
 pulse(s,c,100);
 check(s);
 if(amount){
  const r=Object.values(s.waterCycle.regions)[0];
  assert(r.ocean&&marineWaterAt(s,r.ocean.x,r.ocean.y));
 }
 return [sum(s.voxelWater),sum(s.snowWater),s.waterCycle.precipitated];
};
const drizzle=measure(.22)[0],regular=measure(.62)[0],storm=measure(1.18)[0];
console.log({drizzle,regular,storm,snow:measure(0,.63),hail:measure(.40,0,.23),mixed:measure(.34,.38)});
assert(drizzle>=8&&drizzle<=13,'Drizzle still collects slowly rather than vanishing');
assert(regular>=25&&regular<=36,'Regular rain leaves water without the old buildup');
assert(storm>=52&&storm<=68,'Storms generate more water but do not use the old rate');
const [liquid,snow]=measure(0,.63);
assert.equal(liquid,0);assert(snow>90,'Pure snowfall still accumulates at its original rate');
const [sleetWater,sleetSnow]=measure(.34,.38);
assert(sleetWater>7&&sleetWater<36&&sleetSnow>40,'Sleet still deposits both water and snow');
assert.deepEqual(measure(1.18,0,0,0),[0,0,0],'Rainfall can still be disabled');
assert(measure(.62,0,0,2)[0]>regular*1.7,'Higher recharge setting still increases runoff');
const s=make(1),c={rain:.62,snow:0,temperature:8};
const forecast=realmClimate(s);pulse(s,c,3);
assert.equal(s.waterCycle.precipitated,0,'Nothing falls while first moisture is still in transit');
const copy=JSON.parse(JSON.stringify(s));pulse(s,c,40);pulse(copy,c,40);
assert.deepEqual(copy.waterCycle,s.waterCycle);assert.deepEqual(copy.voxelWater,s.voxelWater);
const count=s.waterCycle.precipitated;
pulse(s,{rain:0,snow:0,temperature:8},30,[]);
assert.equal(s.waterCycle.precipitated,count);check(s);
assert.equal(realmClimate({...s,time:0}).rain,forecast.rain,'Weather display uses the unchanged climate');
