const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE??'playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 for(const d of ['docs','host/public']){
  const page=await b.newPage({viewport:{width:950,height:720}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto((process.env.REALM_LIGHT_TEST_URL??'http://127.0.0.1:45994')+'/'+d+'/realms/realm-lighting.mjs');
  const r=await page.evaluate(async d=>{
   const base='/'+d+'/realms/';
   const {createRealm,enableDirector}=await import(base+'sim.mjs');
   const {groundHeight,setRealmOptions}=await import(base+'world.mjs');
   const {createRealm3d}=await import(base+'render3d.mjs');
   const {drawRealm}=await import(base+'render.mjs');
   const {reliefProject,reliefHeight}=await import(base+'terrain3d.mjs');
   const s=createRealm(123,3);enableDirector(s);
   s.time=155;
   setRealmOptions(s,{weatherIntensity:0});
   Object.assign(s,{people:{},foes:{},buildings:{},nodes:{},drops:{},roads:{},roadTypes:{},waterFeeds:{},tileEarth:{},outdoorFurniture:{}});
   const p=s.players[2];Object.assign(p,{x:.5,y:.5,vision:{},fogRevision:2,inside:null});
   for(let cy=-1;cy<=1;cy++)for(let cx=-1;cx<=1;cx++)p.vision[cx+','+cy]=Array(16).fill(65535);
   for(let y=-17;y<=17;y++)for(let x=-17;x<=17;x++){
    s.nodes[x+','+y]={kind:'clear'};s.tileEarth[x+','+y]=10*(.4-groundHeight(s,x+.5,y+.5));
   }
   s.mapRevision++;
   const canvas=document.createElement('canvas');canvas.width=640;canvas.height=440;document.body.appendChild(canvas);
   const ctx=canvas.getContext('2d',{willReadFrequently:true}),cam={x:p.x,y:p.y,w:640,h:440,scale:27},view=createRealm3d(canvas);
   const samples={};
   const draw=(mode,i,time)=>{
    cam.fp=mode==='fp'?{yaw:0,pitch:-.40,fov:1.1}:null;
    if(mode==='flat')drawRealm(canvas,ctx,s,p,cam,null,new Map(),i,time,true);
    else if(!view.draw(ctx,s,p,cam,null,new Map(),i,time,true))throw Error('relief renderer not available');
    const x=mode==='fp'?4.5:3.5,y=.5,h=reliefHeight(s,x,y);
    const pos=mode==='flat'?{x:320+(x-cam.x)*cam.scale,y:220+(y-cam.y)*cam.scale}:reliefProject(cam,x,y,h);
    const px=Math.floor(pos.x),py=Math.floor(pos.y);
    if(px<5||py<5||px>635||py>435)throw Error('bad sample '+mode+' '+JSON.stringify(pos));
    const img=ctx.getImageData(px-4,py-4,8,8).data;
    return Array.from({length:3},(_,i)=>img.reduce((n,v,j)=>n+(j%4===i?v:0),0)/64);
   };
   for(const mode of ['flat','ortho','fp']){
    s.outdoorFurniture={};
    for(let i=0;i<15;i++)draw(mode,i/24,155);
    const dark=draw(mode,1,155);
    s.outdoorFurniture.test={id:'test',kind:'lanternPost',item:'furn_lanternPost',x:4.1,y:1.22,angle:0,state:{litUntil:400}};
    const lit=draw(mode,1.1,155);
    s.outdoorFurniture={};
    const day=draw(mode,1.2,70);
    samples[mode]={dark,lit,day};
   }
   return {backend:canvas.dataset.backend,samples};
  },d);
  console.log(d,JSON.stringify(r));
  assert.equal(r.backend,'webgl','solid and liquid shaders compiled in Chromium');
  for(const mode of ['flat','ortho','fp']){
   const {dark,lit,day}=r.samples[mode];
   assert(lit[0]>dark[0]+16,mode+' scene gains light, not just a fixture sprite');
   assert(day.reduce((a,b)=>a+b)>dark.reduce((a,b)=>a+b)*2.0,mode+' night actually darkens the scene');
  }
  assert.deepEqual(errors,[]);await page.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
