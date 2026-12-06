// Shared, deterministic realm for game browser and native authority tests.
export function seedCommandFixture(S,W,s,owner=2){
 const d=s.director;
  s.localDialogue=true;S.enableWarPlanning(s);
  W.setRealmOptions(s,{visitorRate:0,hazards:0,worldEvents:0,weatherIntensity:0,hunger:0,thirst:0,townGrowth:0});
  for(const k of ['lastSurvey','nextWildSurvey','nextEvent','nextPioneers','nextCampSeed'])d[k]=1e8;
  const p=s.players[owner];Object.assign(p,{x:0,y:0,inside:'command',face:1,aimX:1,aimY:0,nextRefresh:1e8});
  const lot=(id,type,x,y,more={})=>({id,type,x,y,hp:100,stock:{},qualities:{},queue:[],flag:'flag',radius:1.22,owner:p.role,angle:0,door:{hp:45,open:true,locked:false},...more});
  s.buildings.flag=lot('flag','flag',-6,-6,{radius:.65});
  s.buildings.command=lot('command','warCommand',0,0,{warCamp:'camp'});
  const dirs={north:[0,-1],south:[0,1],east:[1,0],west:[-1,0]};
  const gates=Object.fromEntries(Object.entries(dirs).map(([side,[dx,dy]])=>{
   const x=dx*8,y=dy*8,id='gate:'+side;
   s.walls[id]={id,x,y,hp:55,kind:'wood',owner:p.role,flag:'flag',a:{x:x-dy,y:y-dx},b:{x:x+dy,y:y+dx},gate:{side,open:true}};
   return [side,{id,x,y,dx,dy,built:true}];
  }));
  s.warCamps={[owner]:{id:'camp',status:'ready',owner,x:0,y:0,radius:8,flag:'flag',command:{id:'command',x:0,y:0},table:{x:.2,y:0},bell:{x:2,y:1,built:true},gates,projects:[],fires:[],supplies:{},sightings:{}}};
  const resident=(id,name,x,y)=>({id,name,x,y,flag:'flag',hp:100,maxHp:100,settled:true,pack:{},quality:{},food:100,water:100,mealUntil:8000,
   weapon:'sword',armor:'armor',unit:{kind:'melee',stage:'active',base:null,camp:null},royalRegiment:'regiment',militaryRank:id==='captain'?'captain':'soldier'});
  s.people.captain=resident('captain','Captain Kett',4,2);
  s.people.soldier=resident('soldier','Soldier Tana',4,1);
  d.royalRegiments={regiment:{id:'regiment',flag:'flag',captain:'captain',members:['captain','soldier']}};
  for(let y=-12;y<=12;y++)for(let x=-12;x<=12;x++){
   s.nodes[x+','+y]={kind:'clear'};(s.tileEarth??={})[x+','+y]=-10*W.groundHeight(s,x+.5,y+.5);
  }
  s.mapRevision++;S.reveal(s,p,20);
  p.warPlanPapers=['enemy-paper'];
  s.battlePlans={plans:{},claimed:{},papers:{'enemy-paper':{id:'enemy-paper',title:'Break War Party',camp:'rival-camp',gate:'south',broken:true,revision:3,
   rows:[{orders:[{id:'rival',name:'Rival captain',kind:'ranged',formation:'line',tactic:'captain',spread:'normal',maneuver:'retreat'}]}]}},serial:8};
 return s;
}
