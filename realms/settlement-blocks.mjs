// Street blocks are closed by real roads before lots are surveyed.
const key=p=>p.x+','+p.y;
const pt=p=>({x:p.x+.5,y:p.y+.5});
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const lineGap=(p,a,b)=>{
 const x=b.x-a.x,y=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));
 return Math.hypot(p.x-a.x-x*t,p.y-a.y-y*t);
};
export function insideSettlementBlock(p,block,margin=0){
 const {outline,bounds}=block;
 if(p.x<bounds[0]+margin||p.y<bounds[1]+margin||p.x>bounds[2]-margin||p.y>bounds[3]-margin)return false;
 let inside=false;
 for(let i=0,j=outline.length-1;i<outline.length;j=i++){
  const a=outline[i],b=outline[j];
  if(margin&&lineGap(p,a,b)<margin)return false;
  if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
 }
 return inside;
}
function surveyBlock(border,radius,lot){
 const outline=border.map(pt),xs=outline.map(p=>p.x),ys=outline.map(p=>p.y);
 const bounds=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
 const block={outline,bounds};
 if(bounds[2]-bounds[0]<radius*2+2||bounds[3]-bounds[1]<radius*2+2)return null;
 let checks=0;
 for(let y=Math.ceil(bounds[1]+radius);y<bounds[3]-radius;y+=2)
  for(let x=Math.ceil(bounds[0]+radius);x<bounds[2]-radius;x+=2){
   const p={x:x+.5,y:y+.5};
   if(!insideSettlementBlock(p,block,radius)||++checks>18)continue;
   if(lot(p)){block.example=p;return block;}
  }
 return null;
}
// Join actual street arms around a district. An attractive empty loop is
// rejected if no point inside can hold a full cleared building footprint.
export function closeSettlementBlocks({center,arms,curve,open,step,existing,lot,margin=4.65,limit=2}){
 const blocks=[],reserved=new Set(arms.flatMap(a=>a.path.map(key)));
 const approvedEdges=new Set();
 const add=(a,b)=>[key(a),key(b)].sort().join('/');
 for(const a of arms)for(let i=1;i<a.path.length;i++)approvedEdges.add(add(a.path[i-1],a.path[i]));
 const nearPair=(a,b)=>Math.abs(a.dir-b.dir)%2===1;
 const pairs=[];
 for(let i=0;i<arms.length;i++)for(let j=i+1;j<arms.length;j++)if(nearPair(arms[i],arms[j]))pairs.push([arms[i],arms[j]]);
 pairs.sort(([a,b],[c,e])=>Math.min(c.path.length,e.path.length)-Math.min(a.path.length,b.path.length));
 function validPath(path,p,q){
  if(path.length<10||key(path[0])!==key(p)||key(path.at(-1))!==key(q)||new Set(path.map(key)).size!==path.length)return false;
  for(let k=0;k<path.length;k++){
   const v=path[k],a=path[k-1];
   if(!open(v.x,v.y)||a&&(!step(a,v)||a.x!==v.x&&a.y!==v.y&&approvedEdges.has(add({x:v.x,y:a.y},{x:a.x,y:v.y}))))return false;
   if(k>0&&k<path.length-1&&(reserved.has(key(v))||existing(v)&&existing(a)&&k>1))return false;
  }
  return true;
 }
 function accept(path,block){
  for(let i=0;i<path.length;i++){
   const p=path[i];reserved.add(key(p));if(i)approvedEdges.add(add(path[i-1],p));
  }
  blocks.push({path,block});
 }
 for(const [a,b] of pairs){
  if(blocks.length>=limit)break;
  let selected=null;
  for(const f of [1,.84,.70]){
   const i=Math.floor((a.path.length-1)*f),j=Math.floor((b.path.length-1)*f),p=a.path[i],q=b.path[j];
   if(d(p,q)<margin*2.45||d(p,center)<margin*2.1||d(q,center)<margin*2.1)continue;
   const corner={x:p.x+q.x-center.x,y:p.y+q.y-center.y};
   for(const inset of [.86,1,.72]){
    const outer={x:Math.round((p.x+q.x)/2+(corner.x-(p.x+q.x)/2)*inset),y:Math.round((p.y+q.y)/2+(corner.y-(p.y+q.y)/2)*inset)};
    const first={x:Math.round((p.x+outer.x)*.5),y:Math.round((p.y+outer.y)*.5)};
    const last={x:Math.round((q.x+outer.x)*.5),y:Math.round((q.y+outer.y)*.5)};
    const path=curve(p,first,outer,last,q);
    if(!validPath(path,p,q))continue;
    const outline=[...a.path.slice(0,i),...path,...b.path.slice(1,j).reverse()];
    const block=surveyBlock(outline,margin,lot);
    if(block){selected={path,block};break;}
   }
   if(selected)break;
  }
  if(selected)accept(selected.path,selected.block);
 }
 // A riverside or hillside community may have only one long usable avenue.
 // Use two junctions on that same avenue rather than forcing another spoke.
 for(const a of [...arms].sort((a,b)=>b.path.length-a.path.length)){
  if(blocks.length>=limit)break;
  const candidates=[[.12,.86],[.23,.97],[.07,.67],[.39,.97]];
  let chosen=null;
  for(const [left,right] of candidates){
   const i=Math.floor((a.path.length-1)*left),j=Math.floor((a.path.length-1)*right),p=a.path[i],q=a.path[j],length=d(p,q);
   if(length<margin*2.55)continue;
   const nx=(q.y-p.y)/length,ny=(p.x-q.x)/length;
   for(const width of [margin*2.65,margin*3.25,margin*2.4])for(const sign of [-1,1]){
    const shift=o=>({x:Math.round(o.x+nx*width*sign),y:Math.round(o.y+ny*width*sign)});
    const path=curve(p,shift(p),shift(q),q);
    if(!validPath(path,p,q))continue;
    const outline=[...path,...a.path.slice(i+1,j).reverse()];
    const block=surveyBlock(outline,margin,point=>!blocks.some(row=>insideSettlementBlock(point,row.block))&&lot(point));
    if(block){chosen={path,block};break;}
   }
   if(chosen)break;
  }
  if(chosen)accept(chosen.path,chosen.block);
 }
 return blocks;
}
