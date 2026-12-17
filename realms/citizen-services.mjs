/* One starter commission per resident and hero, generated only when they talk.
   Specialties refer to real inventory items and room fixtures, not UI-only props. */
const starterLedger = ['furn_slate','furn_ledger'];
const starterJoinerTools = ['hatchet'];
const starterMeleeTools = ['quarterstaff','sword','axe'];
const starterRangedTools = ['bow','crossbow'];
const starterMagicTools = ['wand','spellstaff','book'];
const starterPrep = (title,verb,fixtures,tools,materials,stat,fee,seconds) =>
 Object.freeze({title,verb,fixtures,tools,materials,stat,fee,seconds});
const starterServices=Object.freeze({
 gatherer:starterPrep('Trail provisions','Sort travel provisions',['basket','bowl'],['furn_basket','furn_bowl'],{serviceberry:2,fiber:2},'perception',2,5),
 lumber:starterPrep('Sound timber','Trim and test a beam',['log','bench','logs'],starterJoinerTools,{wood:2,fiber:1},'strength',3,6),
 mine:starterPrep('A clean sample','Break and grade stone',['mine','ore','cart'],['pick'],{stone:2,ore:1},'strength',4,6),
 store:starterPrep('Stock for the shelves','Mark and bundle a consignment',['crate','shelf'],['furn_basket','furn_slate'],{wood:1,fiber:2},'endurance',2,5),
 builder:starterPrep('A square foundation','Measure and lay out a footing',['table','rack'],['shovel','furn_slate'],{wood:1,stone:2},'endurance',4,7),
 market:starterPrep('Market day samples','Weigh and tag a sample load',['scales','counter'],starterLedger,{serviceberry:1,fiber:2},'charisma',3,5),
 bank:starterPrep('A balanced book','Mark the accounts for reconciliation',['ledger','table','scales','counter'],starterLedger,{fiber:2,stone:1},'intelligence',4,6),
 tavern:starterPrep('A warm welcome','Lay out a tasting for travelers',['hearth','table','counter'],['furn_bowl'],{serviceberry:2,water:1,wood:1},'charisma',3,6),
 school:starterPrep('A lesson in letters','Lay out a letter lesson',['desk','slate','books'],['furn_slate'],{stone:1,fiber:2},'intelligence',3,5),
 posthouse:starterPrep('Sealed for the road','Prepare a dispatch for sealing',['ledger','counter','table'],starterLedger,{fiber:2,wood:1},'agility',3,5),
 smith:starterPrep('The smith’s sample','Mark and dress test metal',['anvil','forge'],['pick','furn_slate'],{ore:2,wood:1},'strength',5,7),
 bloomery:starterPrep('A good charge','Sort and measure a furnace charge',['kiln','anvil','ore'],['pick'],{ore:2,wood:2},'endurance',5,8),
 joinery:starterPrep('A fitted joint','Rough-fit a timber joint',['bench'],starterJoinerTools,{wood:2,fiber:1},'agility',4,6),
 tannery:starterPrep('A better steep','Measure a tannin bath',['vat','bench'],['furn_bowl'],{bark:2,water:1},'endurance',4,6),
 loomhouse:starterPrep('Threads under tension','Grade fiber and measure a warp',['loom'],['furn_basket'],{fiber:3},'agility',3,7),
 dyehouse:starterPrep('A color that holds','Mix a color test',['vat','bowl'],['furn_bowl'],{serviceberry:1,water:1,fiber:1},'perception',4,7),
 pottery:starterPrep('Clay without cracks','Knead and test a throwing sample',['wheel','kiln'],['shovel','furn_bowl'],{clay:2,water:1},'agility',4,7),
 glassworks:starterPrep('A clearer melt','Sift a trial melt',['kiln','bench'],['furn_bowl'],{sand:2,wood:1},'intelligence',5,7),
 gristmill:starterPrep('Coarse or fine','Grade a tray of grain',['millstone','sack'],['furn_bowl'],{grain:2},'endurance',3,6),
 bakehouse:starterPrep('Bread for a neighbor','Mix a test portion of dough',['table','kiln'],['furn_bowl'],{grain:2,water:1},'endurance',3,6),
 farmstead:starterPrep('A better sowing','Sort and soak planting seed',['crib','basket','bench'],['shovel'],{seed:2,water:1},'endurance',3,7),
 barracks:starterPrep('A watchman’s drill','Drill guard changes and fit a practice grip',['rack','table'],starterMeleeTools,{wood:1,fiber:2},'strength',3,6),
 range:starterPrep('A truer shot','Check the range marks and fletching',['target','rack'],starterRangedTools,{wood:1,fiber:2},'perception',4,6),
 university:starterPrep('An even ward','Set out a practice ward',['lectern','books','table'],starterMagicTools,{crystal:1,fiber:1},'intelligence',4,7),
 trapperYard:starterPrep('A steadier field kit','Test a field frame',['bench','rack'],['hatchet','shovel'],{wood:2,fiber:1},'agility',4,7),
 advisor:starterPrep('A neighbor’s tally','Record the settlement’s needs',['ledger','desk','table','counter'],starterLedger,{fiber:2,stone:1},'charisma',2,5),
 planter:starterPrep('Seed for next season','Set aside seed for replanting',['sack','crate','table','basket'],['furn_basket','shovel'],{seed:2,water:1},'endurance',2,6),
 household:starterPrep('Make it last','Prepare a household repair',['bench','table','stool','seatBench','chair','chest','crate'],['furn_slate','furn_bowl'],{fiber:2,wood:1},'endurance',1,4)
});
export const STARTER_SERVICE_LIMIT=96;
export const STARTER_SERVICE_ACTIVE_LIMIT=8;
export function starterServiceEligible(s,n){
 return s?.citizenServicesVersion===1&&n?.hp>0&&n.settled&&!n.child&&!n.party&&!n.messenger&&n.mode!=='leaving'&&!!n.flag;
}
const starterServiceRoll=(seed,id)=>{
 let x=seed|0;
 for(const c of String(id))x=Math.imul(x^c.charCodeAt(0),16777619);
 return (x^(x>>>17))>>>0;
};
export function starterServiceQuote(s,n,kind,site,favor,talent,workRate,display){
 const plan=starterServices[kind];
 if(!plan)return null;
 const keyed=starterServiceRoll(s.seed,n.id),items=Object.keys(plan.materials),materials={...plan.materials};
 // Each worker's commission points to their own actual furnishing and
 // has a fixed material list and fee once offered. Nothing is revealed
 // or allocated for untouched residents.
 if(keyed%4===0)materials[items[keyed%items.length]]++;
 const skill=Math.max(.75,Math.min(1.25,Number.isFinite(talent)?talent:1));
 const seconds=Math.max(3,Math.ceil((plan.seconds+(keyed%3)) / Math.max(.72,workRate*skill)));
 const fee=Math.max(1,Math.ceil(plan.fee+.30*(seconds-plan.seconds)+((keyed%5)-2)*.4- Math.min(favor,80)/40));
 const tools=plan.tools.slice();
 const label=site.fixture?(site.fixture.kind==='bench'?'Workshop Table':display(site.fixture.item)):site.type==='flag'?'Claim flag':display(site.type);
 const place=site.fixture?label+' in the '+display(site.type):label;
 return {kind:'service',name:plan.title+' for '+n.name,description:plan.verb+' at '+place+'.',
  service:{profession:kind,building:site.id,fixture:site.fixture?.id??null,fixtureKind:site.fixture?.kind??null,
   label,tools,materials,seconds,fee}};
}
export function starterServicePlan(kind){
 return Object.hasOwn(starterServices,kind)?starterServices[kind]:null;
}
