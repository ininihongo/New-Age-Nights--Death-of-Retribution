import {buildHexGround} from './render3d.mjs';
import {makeGroundShading} from './render.mjs';
let world=null,hero=null;
self.onmessage=({data:{batch,s,p,c,jobs}})=>{
 try{
  if(s){world=s;hero=p;}
  if(!world||!hero)throw Error('Terrain snapshot unavailable');
  const shade=makeGroundShading(world,c,Math.round(c.snowCover*10)/10);
  for(const j of jobs){
   const meshes=[...buildHexGround(world,shade,j.cells,j.detail,hero,j.coarse)];
   const transfer=meshes.map(([,m])=>m.values.buffer);
   self.postMessage({batch,key:j.key,mesh:meshes},transfer);
  }
  self.postMessage({batch,done:true});
 }catch(e){self.postMessage({batch,error:String(e)});}
};
