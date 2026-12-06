import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=n=>import(pathToFileURL(resolve(process.argv[2],n+'.mjs')));
const {createRealm,enableDirector,enableRealmArmory,realmArmoryStatus,createNpcArmsOrder,buildingsOf}=await load('sim');
const {advisorRecordThreat,advisorTick,townDefenseBrief,reviewNpcArmOrders}=await load('advisor');
const {quoteRealmRequisition,commissionSummary}=await load('requisition');
const {DAY}=await load('world');
const s=createRealm(8686,3);enableDirector(s);enableRealmArmory(s);
s.localDialogue=true;s.time=23;
s.players[2]={id:'p2',role:2,x:15,y:15,hp:100};
const f={id:'capital',type:'flag',x:15,y:15,radius:1,owner:2,advisor:'counsel',hp:100,flag:'capital'};
const worker=(id,other={})=>({id,x:15.5,y:15,name:id,flag:f.id,hp:80,settled:true,pack:{},...other});
const n=s.people={counsel:worker('counsel',{advisor:{}}),sentry:worker('sentry',{watch:{kind:'melee'},weapon:'sword',armor:'armor'}),smith:worker('smith',{job:'forge'})};
s.buildings={capital:f,forge:{id:'forge',type:'smith',flag:f.id,hp:100,x:18,y:15,stock:{},queue:[]},
 store:{id:'store',type:'store',flag:f.id,hp:100,x:21,y:15,stock:{food:19,water:14,wood:35,fiber:28,ore:31,stone:12,bow:2,leathers:1,hatchet:3},qualities:{}},
 barracks:{id:'barracks',type:'barracks',flag:f.id,hp:100,x:12,y:14,stock:{}},
 tower:{id:'tower',type:'tower',flag:f.id,hp:100,x:10,y:16,stock:{}}
};
const reports=[];
const api={buildingsOf,armoryStatus:realmArmoryStatus,commissionSummary,quoteRealmRequisition,createNpcArmsOrder,
 feed:()=>true,isNight:()=>false,pushReport:(s,name,message,kind,meta)=>reports.push({name,message,kind,meta}),
 chooseHousing:()=>null,chooseWork:()=>null,walk:()=>{},atBuilding:x=>x,noteWorld:()=>{},talk:()=>{}};
const foe={id:'raider',creature:'Orc scout',x:22.85,y:9.71,hp:30};
s.foes={raider:foe,unseen:{id:'unseen',creature:'Hidden rogue',x:17,y:10,hp:30}};
advisorRecordThreat(s,f,n.sentry,foe,3);
f.requisitions=[
 {id:'finished',status:'done',order:{bow:1},goods:{bow:1}},
 {id:'waiting',status:'waiting',order:{hatchet:2},missing:{ore:2}}
];
const recent=townDefenseBrief(s,n.counsel,f,api),line=label=>recent.sections.find(x=>x.label===label)?.text;
assert.match(line('Reserve arms'),/0 melee, 1 ranged, 0 magic/);
assert.match(line('Worker tools'),/3 hatchets/);
assert.match(line('Defense'),/1 melee.*1 towers/);
assert.match(line('Hostile sightings'),/3 Orc scout.*22, 9/);
assert(!recent.text.includes('Hidden rogue'),'the report cannot magically detect unseen hostiles');
assert.match(line('Requisition finished'),/1 longbow delivered/i);
assert.match(line('Smith'),/2 ore/);
assert.match(line('Recommendations'),/housing/);
assert(advisorTick(s,n.counsel,f,.2,api));assert.equal(reports.length,1);
assert.equal(reports[0].meta.privateTo,2);assert.equal(f.requisitions[0].reportedDay,0);
assert(!townDefenseBrief(s,n.counsel,f,api).sections.some(x=>x.label==='Requisition finished'));
s.time+=DAY;
assert.match(townDefenseBrief(s,n.counsel,f,api).sections.find(x=>x.label==='Hostile sightings').text,/No recent/);
const copy=structuredClone(s);copy.time=24;
const npcFlag=copy.buildings.capital;npcFlag.generated=true;delete npcFlag.crownArmReview;delete npcFlag.requisitions;
copy.director.towns={t:{id:'t',flag:f.id,generated:true,kind:'town',faction:'crown:cap',leader:'sentry'}};
copy.crowns={'crown:cap':{king:'sentry'}};
const before={...copy.buildings.store.stock};
reviewNpcArmOrders(copy,copy.director,api);
const draft=commissionSummary(copy,npcFlag).active;
assert(draft?.order.quarterstaff===1&&draft.order.armor===1);
assert.deepEqual(copy.buildings.store.stock,before,'a real order does not mint gear or consume uncollected supplies');
reviewNpcArmOrders(copy,copy.director,api);assert.equal(npcFlag.requisitions.length,1);
console.log('PASS: stores and reserve kits, actual hostile sightings only, armed defense and tool status, private once-only morning completion, funded NPC king commission and no duplicate order.');

const ammoTown=()=>{
 const a=structuredClone(copy),flag=a.buildings.capital;
 delete flag.crownArmReview;delete flag.requisitions;
 delete a.director.armOrderReviewAt;delete a.director.armOrderCursor;
 for(const id of ['barracks','tower'])delete a.buildings[id];
 a.buildings.range={id:'range',type:'range',flag:flag.id,hp:100,x:12,y:14,stock:{}};
 a.buildings.store.stock={food:30,water:30,wood:50,fiber:50,ore:50,bow:0,leathers:1};
 return a;
};
const stockedCrossbow=ammoTown();
Object.assign(stockedCrossbow.buildings.store.stock,{crossbow:1,arrows:80});
reviewNpcArmOrders(stockedCrossbow,stockedCrossbow.director,api);
assert.deepEqual(commissionSummary(stockedCrossbow,stockedCrossbow.buildings.capital).active?.order,{bolts:1},
 'a reserve crossbow calls for bolts even with abundant arrows');
const fieldedBow=ammoTown(),bowFlag=fieldedBow.buildings.capital;
Object.assign(fieldedBow.buildings.store.stock,{bow:1,arrows:30,bolts:30});
fieldedBow.people.archer=worker('archer',{weapon:'bow',armor:'leathers',unit:{kind:'ranged'}});
fieldedBow.markets={trade:{reserves:{store:{arrows:30,bolts:20}}}};
const bowSummary=townDefenseBrief(fieldedBow,fieldedBow.people.counsel,bowFlag,api);
assert.match(bowSummary.sections.find(o=>o.label==='Ranged supplies')?.text,/0 arrows .*1 equipped.*10 bolts.*No spare arrows/);
const readinessBefore=realmArmoryStatus(fieldedBow,bowFlag);
assert.equal(readinessBefore.ready.ranged,1);
assert.equal(readinessBefore.deployed.ranged,1);
reviewNpcArmOrders(fieldedBow,fieldedBow.director,api);
assert.deepEqual(commissionSummary(fieldedBow,bowFlag).active?.order,{arrows:1},
 'fielded troops with enough kits still restock their own ammunition');
assert.deepEqual(realmArmoryStatus(fieldedBow,bowFlag),readinessBefore,'ordering does not create ammo or alter defense scoring');

const mixed=ammoTown();
Object.assign(mixed.buildings.store.stock,{arrows:8,bolts:0,bow:1});
mixed.people.archer=worker('archer',{watch:{kind:'ranged',issued:'bow'}});
mixed.people.crossbowman=worker('crossbowman',{watch:{kind:'ranged',issued:'crossbow'}});
reviewNpcArmOrders(mixed,mixed.director,api);
assert.deepEqual(commissionSummary(mixed,mixed.buildings.capital).active?.order,{bolts:1});
const noArms=ammoTown();
delete noArms.buildings.range;
reviewNpcArmOrders(noArms,noArms.director,api);
assert(!commissionSummary(noArms,noArms.buildings.capital).active,'a town without a range or ranged troops does not commission ammunition');
console.log('PASS: crossbow reserve uses bolts, fully armed longbow troops replenish arrows, and the advisor reports separate spendable pools excluding caravan commitments.');
