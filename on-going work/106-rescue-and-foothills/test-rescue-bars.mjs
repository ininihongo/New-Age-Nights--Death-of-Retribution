import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=f=>import(pathToFileURL(resolve(process.argv[2],f+'.mjs')));
const {drawRealm,downedCountdown,drawDownedCountdown}=await load('render');
const {createRealm3d}=await load('render3d');
const {createRealm,enableDirector,realmGuest,reveal}=await load('sim');

const patient={id:'p3',role:3,rescue:{state:'downed',duration:180,remaining:90}};
const eye={id:'p2',role:2};
assert.deepEqual(downedCountdown(patient,eye),{fraction:.5,seconds:90,text:'1:30'});
assert.equal(downedCountdown({...patient,rescue:{...patient.rescue,remaining:.15}},eye).text,'0:01');
assert.equal(downedCountdown({...patient,rescue:{...patient.rescue,remaining:181}},eye).text,'3:00');
assert.equal(downedCountdown(patient,patient),null);
for(const state of ['stabilized','carried','resting'])assert.equal(downedCountdown({...patient,rescue:{...patient.rescue,state}},eye),null);
assert.equal(downedCountdown({...patient,rescue:{...patient.rescue,remaining:0}},eye),null);
assert.equal(downedCountdown({...patient,ghost:true},eye),null);

if(!globalThis.Path2D)globalThis.Path2D=class{rect(){}};
const empty=()=>{},gradient={addColorStop(){}};
const fillColors=['#f4cc8f','#ffc078','#ff756f'];
function capture(){
 const bars=[],text=[];
 const api={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:28}),getLineDash:()=>[],
  fillRect(x,y,w,h){if(fillColors.includes(this.fillStyle)) bars.push({color:this.fillStyle,x,y,w,h});},
  fillText(v,x,y){if(/^\d+:\d\d$/.test(v))text.push({v,x,y});}
 };
 const ctx=new Proxy(api,{get:(o,k)=>o[k]??empty});
 return {ctx,bars,text};
}
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,isContextLost:()=>false,createBuffer:()=>({}),createProgram:()=>({})},{get:(o,k)=>o[k]??empty});
const cap=capture();
drawDownedCountdown(cap.ctx,100,80,28,{fraction:.25,seconds:45,text:'0:45'});
assert.deepEqual(cap.text,[{v:'0:45',x:100,y:76}]);
assert.equal(cap.bars[0].color,'#ffc078');
assert(Math.abs(cap.bars[0].w-28*1.68*.25)<.00001);

const owner={createElement(){return {width:700,height:460,getContext:mode=>mode==='2d'?capture().ctx:gl,addEventListener(){},ownerDocument:owner};}};
const canvas={width:700,height:460,dataset:{},ownerDocument:owner};
for(const mode of ['Classic 2D','Orthographic 3D','First-person 3D']){
 const s=createRealm(209191,6);enableDirector(s,{combat:true});
 const p=s.players[2],other=s.players[3]=realmGuest(s,3);
 Object.assign(p,{x:.5,y:.5,vision:{}});Object.assign(other,{x:3.5,y:.5,hp:0,rescue:{state:'downed',duration:180,remaining:180}});
 for(let y=-12;y<=12;y++)for(let x=-12;x<=12;x++)s.nodes[x+','+y]={kind:'clear'};
 reveal(s,p,12);
 const cam={x:p.x,y:p.y,w:700,h:460,scale:30,fp:mode==='First-person 3D'?{yaw:0,pitch:0,fov:1.06}:null};
 const view=mode==='Classic 2D'?null:createRealm3d(canvas);
 const {ctx,bars,text}=capture();
 function tick(hudless=false){
  bars.length=0;text.length=0;
  if(view)assert(view.draw(ctx,s,p,cam,null,new Map(),0,s.time,hudless));
  else drawRealm(canvas,ctx,s,p,cam,null,new Map(),0,s.time,hudless);
  return text.map(t=>t.v);
 }
 assert.deepEqual(tick(),['3:00'],mode+' visible peer receives countdown');
 const full=bars[0].w;
 other.rescue.remaining=26.7;
 assert.deepEqual(tick(),['0:27'],mode+' countdown updates from live status rather than world clock');
 assert.equal(bars[0].color,'#ff756f');
 assert(Math.abs(bars[0].w/full-26.7/180)<1e-6,mode+' elapsed fill');
 assert.deepEqual(tick(true),[],mode+' hidden in clean screenshots');
 other.rescue.state='stabilized';assert.deepEqual(tick(),[],mode+' stabilization clears countdown');
 other.rescue.state='downed';other.ghost=true;assert.deepEqual(tick(),[],mode+' ghost is never labelled');
 other.ghost=false;
 if(cam.fp){
  cam.fp.yaw=Math.PI;assert.deepEqual(tick(),[],mode+' behind camera');
  cam.fp.yaw=0;
  s.walls['v:2,0']={id:'v:2,0',kind:'stone',a:{x:2,y:0},b:{x:2,y:2}};
  assert.deepEqual(tick(),[],mode+' solid wall occludes countdown');
  delete s.walls['v:2,0'];
  assert.deepEqual(tick(),['0:27'],mode+' countdown returns once cover is removed');
 }
 p.vision={};p.fogRevision++;assert.deepEqual(tick(),[],mode+' unseen peers are never labelled');
 console.log('PASS',mode,'live-rendered recognized peer countdown, urgency, visibility and removal.');
}
