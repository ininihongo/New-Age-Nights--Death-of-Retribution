import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

for(const root of process.argv.slice(2)){
 const load=k=>import(pathToFileURL(resolve(root,k+'.mjs')));
 const {addFurnitureModel,addBuildingModel}=await load('assets3d');
 const {architectureFurnishings}=await load('architecture');
 const {RealmMesh}=await load('render3d');
 const {drawFurnitureGhost}=await load('render');
 const {createRealm}=await load('sim');
 const {reliefHeight,reliefProject,ROOM_HEIGHT}=await load('terrain3d');
 const layout={id:'lumber',type:'lumber',x:1.5,y:.5,radius:1.65,angle:.3,hp:100};
 const floorModel=(b,inside)=>{
  const mesh=new RealmMesh();addBuildingModel(mesh,b,0,inside);
  return mesh.values;
 };
 const defaults=architectureFurnishings(layout,0);
 const removed={...layout,furnishingRevision:1,furniture:{removed:{[defaults[0].id]:true}}};
 assert.equal(architectureFurnishings(removed,0).length,defaults.length-1);
 assert(floorModel(removed,0).length<floorModel(layout,0).length,'packed defaults disappear from the rendered mesh');
 const placed={...removed,furnishingRevision:2,furniture:{...removed.furniture,placed:[{id:'temporary',item:'furn_bench',floor:0,x:-.3,y:.1,angle:1.4}]}};
 const furnished=floorModel(placed,0);
 assert.equal(furnished.length,floorModel(layout,0).length);
 assert.notDeepEqual(furnished,floorModel(layout,0),'replaced furniture has its new orientation and position');
 assert.deepEqual(floorModel(placed,null),floorModel(layout,null),'packing furniture does not affect the exterior shell');
 const bench={x:5.4,y:5.6,w:.74,d:.26,t:.34,kind:'bench',ink:'#856148',trim:'#cda574'};
 const model=angle=>{
  const out=new RealmMesh();assert(addFurnitureModel(out,{...bench,angle},3));
  assert(out.values.length>36);
  const a=[];for(let j=0;j<out.values.length;j+=6)a.push(out.values.slice(j,j+3));
  assert(a.every(q=>q.every(Number.isFinite)));return a;
 };
 const flat=model(0),cross=model(Math.PI/2),ox=bench.x,oy=bench.y,approx=(a,b)=>Math.abs(a-b)<1e-9;
 flat.forEach(([x,y,z],i)=>assert(approx(cross[i][0],ox-y+oy)&&approx(cross[i][1],oy+x-ox)&&approx(cross[i][2],z)));
 class Ink{
  constructor(){this.fills=[];this.strokes=[];this.turns=[];this.balance=0;this.paths=0;}
  save(){this.balance++;}restore(){this.balance--;}translate(){}rotate(a){this.turns.push(a);}
  beginPath(){this.points=[];this.paths++;}
  moveTo(x,y){this.points.push([x,y]);}lineTo(x,y){this.points.push([x,y]);}closePath(){}
  fill(){this.fills.push({points:[...this.points],ink:this.fillStyle,alpha:this.globalAlpha});}
  stroke(){this.strokes.push({points:[...this.points],ink:this.strokeStyle,alpha:this.globalAlpha});}fillRect(){}
  setLineDash(){}
 }
 const s=createRealm(321,5);
 s.buildings.room={id:'room',type:'house',x:5.22,y:5.49,radius:2,hp:100};
 const cam={x:5.4,y:5.6,w:820,h:560,scale:29,h3:reliefHeight(s,5.22,5.49)+ROOM_HEIGHT};
 const pose={...bench,building:'room',story:1,angle:Math.PI/2,valid:true};
 const classic=new Ink();assert(drawFurnitureGhost(classic,s,cam,pose,false));
 assert.deepEqual(classic.turns,[Math.PI/2]);assert.equal(classic.balance,0);
 const c=classic.strokes[0];assert.equal(c.points.length,4);assert.equal(c.ink,'#a6f3c6');
 assert(approx(Math.abs(c.points[1][1]-c.points[0][1]),bench.w*cam.scale));
 const relief=new Ink();assert(drawFurnitureGhost(relief,s,cam,{...pose,valid:false},true));
 assert(relief.fills.length>classic.fills.length+6);assert.equal(relief.balance,0);
 assert.equal(relief.strokes[0].ink,'#ff9b91');
 const a=relief.strokes[0].points[0],b=reliefProject(cam,pose.x+pose.d/2,pose.y-pose.w/2,cam.h3+.055);
 assert(approx(a[0],b.x)&&approx(a[1],b.y),'same rotated footprint is projected on the current interior floor');
 const far=new Ink();assert(!drawFurnitureGhost(far,s,cam,{...pose,x:5000},true));assert.equal(far.paths,0);
 console.log(root+': exact solid mesh rotation, overlaid Classic and Relief ghosts, validation color, upper-floor projection and offscreen culling.');
}
