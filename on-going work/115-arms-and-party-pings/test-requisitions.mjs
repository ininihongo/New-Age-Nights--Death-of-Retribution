import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=name=>import(pathToFileURL(resolve(process.argv[2],name+'.mjs')));
const {createRealm,enableDirector,applyRealm,realmGuest,advanceRealm,createNpcArmsOrder,
 enableCargoLimits,roomBounds}=await load('sim');
const {groundHeight,setRealmOptions,distance}=await load('world');
const {commissionSummary,quoteRealmRequisition}=await load('requisition');
const kit={sword:1,armor:1,hatchet:1,arrows:1,ironFittings:1};
function fixture(){
 const s=createRealm(123,3),d=enableDirector(s,{combat:true});s.localDialogue=true;enableCargoLimits(s);
 setRealmOptions(s,{hazards:0,worldEvents:0,weatherIntensity:0,hunger:0,thirst:0,visitorRate:0,expeditions:0,townGrowth:0,raidFrequency:0,
  commissionSpeed:4,workSpeed:4});
 s.nodes={};s.buildings={};s.people={};s.foes={};s.drops={};s.roads={};s.walls={};s.claims={};s.tileEarth={};
 for(let y=-14;y<=14;y++)for(let x=-14;x<=14;x++){
  s.nodes[x+','+y]={kind:'clear'};s.tileEarth[x+','+y]=-10*groundHeight(s,x+.5,y+.5);
 }
 s.mapRevision++;d.lastSurvey=1e8;d.nextEvent=1e8;
 const p=s.players[2],g=s.players[3]=realmGuest(s,3);
 const lot=(id,type,x,y,more={})=>({id,type,x,y,hp:100,stock:{},qualities:{},queue:[],flag:'flag',radius:type==='flag'?.65:1.15,owner:p.role,
  door:{hp:45,open:true,locked:false},angle:0,...more});
 const flag=s.buildings.flag=lot('flag','flag',0,0,{advisor:'a'});
 const store=s.buildings.store=lot('store','store',-2,3,{stock:{wood:10,ore:15,fiber:7,charcoal:2,ironBar:4,water:15,food:15}});
 const forge=s.buildings.forge=lot('forge','smith',5,0,{civicForge:{next:1e8}});
 const citizen=(id,x,y,more={})=>({id,name:id,x,y,flag:'flag',hp:100,home:null,settled:true,pack:{},quality:{},mealUntil:5000,...more});
 const smith=s.people.b=citizen('b',forge.x-roomBounds(forge).w*.37,forge.y,{job:'forge',inside:'forge'});
 const advisor=s.people.a=citizen('a',.8,0,{advisor:{}});
 Object.assign(p,{x:1.1,y:0,nextRefresh:1e8});Object.assign(g,{x:p.x,y:p.y,nextRefresh:1e8});
 return {s,p,g,flag,store,forge,smith,advisor};
}
const request=(s,p,n,order=kit)=>applyRealm(s,p.role,{action:'armsRequisition',id:n.id,order});
const ok=v=>assert(v.ok,v.message);
const advance=(s,elapsed)=>advanceRealm(s,elapsed,[]);
{
 const {s,p,g,forge,flag,advisor,smith,store}=fixture();
 const quote=quoteRealmRequisition(s,kit);ok(quote);assert(quote.requirements.ore>0);assert(quote.goods.arrows>1);assert(quote.seconds>0);
 assert(!canUse({__proto__:null,totallyUnknown:1}));
 assert(!canUse(JSON.parse('{"__proto__":1}')));
 assert(!canUse({axe:1.5}));assert(!canUse({sword:30,armor:30,hatchet:30}));
 function canUse(order){return quoteRealmRequisition(s,order).ok;}
 assert(!request(s,g,advisor).ok,'guest cannot submit another town’s requisition');
 assert(!request(s,p,smith).ok,'must actually reach smith');p.x=advisor.x+25;
 assert(!request(s,p,advisor).ok,'must actually reach advisor');p.x=advisor.x+.2;
 store.stock.ore=0;
 ok(request(s,p,advisor));const job=commissionSummary(s,flag).active;
 assert.equal(job.status,'delivering');
 assert(!request(s,p,advisor).ok,'cannot overwrite the live order');
 const first={x:advisor.x,y:advisor.y};advance(s,.2);
 assert(distance(advisor,first)>0&&distance(advisor,forge)>1.5,'advisor actually walks to the smith');
 for(let i=0;i<200&&job.status!=='waiting';i++)advance(s,.2);
 assert.equal(job.status,'waiting',JSON.stringify({a:[advisor.x,advisor.y],b:[smith.x,smith.y],job}));
 assert.equal(job.missing.ore,quote.requirements.ore);
 assert.equal(store.stock.wood,10,'does not charge before materials are available');
 assert(s.director.reports.some(r=>r.privateTo===p.role&&r.text.includes('Short in the storehouse')));
 store.stock.ore=15;
 for(let i=0;i<200&&!Object.keys(job.cargo).length;i++)advance(s,.2);
 assert(Object.keys(job.cargo).length,'smith walks to storehouse and physically takes ingredients');
 const copy=JSON.parse(JSON.stringify(s));advance(copy,520);
 const completed=commissionSummary(copy,copy.buildings.flag).latest;
 assert.equal(completed.status,'done',JSON.stringify({completed,b:copy.people.b}));
 for(const [k,n] of Object.entries(quote.requirements))assert.equal(copy.buildings.store.stock[k]??0,store.stock[k]+(job.cargo[k]??0)-n, 'material '+k);
 for(const [k,n] of Object.entries(quote.goods))assert.equal(copy.buildings.store.stock[k],n,'output '+k);
 assert.equal(copy.buildings.store.qualities.sword,5);
 assert.equal(copy.players[2].pack.sword,undefined,'the stock belongs to town, not the ruler’s pack');
 assert(copy.director.journal.some(r=>r.type==='arms.completed'));
}
{
 const {s,p,flag,store,smith}=fixture();
 Object.assign(p,{x:smith.x+.2,y:smith.y,inside:'forge'});ok(request(s,p,smith,{sword:1}));
 const job=commissionSummary(s,flag).active;
 for(let i=0;i<200&&!Object.keys(job.cargo).length;i++)advance(s,.2);
 assert(Object.keys(job.cargo).length);
 delete smith.job;advance(s,3.4);
 assert.equal(job.smith,null,'absent workers cannot silently finish orders');
 const replacement=s.people.replacement={...smith,id:'replacement',name:'Replacement',job:'forge',pack:{}};
 advance(s,190);assert.equal(job.status,'done');
 assert.equal(store.stock.sword,1);assert.equal(replacement.pack.sword,undefined);
}
{
 const {s,p,flag,forge,store,smith}=fixture();
 Object.assign(p,{x:smith.x+.2,y:smith.y,inside:'forge'});ok(request(s,p,smith,{hatchet:1}));
 const job=commissionSummary(s,flag).active;
 for(let i=0;i<200&&!Object.keys(job.cargo).length;i++)advance(s,.2);
 const inTransit={...job.cargo};assert(Object.values(inTransit).some(n=>n>0));
 const before=Object.values(s.drops).map(r=>r.id);forge.hp=0;advance(s,4);
 assert.equal(job.status,'cancelled');
 const refund=Object.values(s.drops).find(r=>!before.includes(r.id)&&Object.keys(inTransit).every(k=>r.pack[k]===inTransit[k]));
 assert(refund,'lost forge refunds collected materials without cloning or discarding them');
 assert.equal(store.stock.hatchet,undefined);
}
{
 const {s,flag,store}=fixture();
 assert(!createNpcArmsOrder(s,flag,{hatchet:1}).ok,'internal autonomous path cannot commission in a player town');
 flag.generated=true;ok(createNpcArmsOrder(s,flag,{hatchet:1}));
 assert(!createNpcArmsOrder(s,flag,{hatchet:1}).ok,'NPC town cannot duplicate open orders');
 advance(s,150);
 assert.equal(commissionSummary(s,flag).latest.status,'done');
 assert.equal(store.stock.hatchet,1);
}
console.log('PASS requisitions: validated quotes and multiplayer authority, physical advisor delivery and report, material waits, smith hauling, saved cargo/resume, reassignment/refund, real stock, NPC orders.');

{
 const {realmArmoryStatus,buildingsOf,enableRealmArmory}=await load('sim');
 const {reviewNpcArmOrders}=await load('advisor');
 const {s,flag,store,advisor}=fixture();
 enableRealmArmory(s);flag.generated=true;
 s.director.towns={capital:{id:'capital',flag:flag.id,generated:true,kind:'town',faction:'crown:capital',leader:advisor.id}};
 s.buildings.range={id:'range',type:'range',flag:flag.id,hp:100,x:8,y:11,stock:{}};
 Object.assign(store.stock,{crossbow:1,leathers:1,arrows:20});
 const api={buildingsOf,armoryStatus:realmArmoryStatus,commissionSummary,quoteRealmRequisition,createNpcArmsOrder};
 reviewNpcArmOrders(s,s.director,api);
 const job=commissionSummary(s,flag).active;
 assert.deepEqual(job?.order,{bolts:1});
 assert.equal(store.stock.bolts,undefined,'reserve does not appear before the smith finishes');
 const copy=JSON.parse(JSON.stringify(s));advance(copy,150);
 assert.equal(copy.buildings.flag.requisitions[0].status,'done');
 assert.equal(copy.buildings.store.stock.bolts,job.goods.bolts);
 assert.equal(copy.buildings.store.stock.arrows,20);
 console.log('PASS: autonomous crossbow resupply makes and deposits real bolts after save and reload.');
}
