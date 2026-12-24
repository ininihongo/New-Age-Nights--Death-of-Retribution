// Magical tracking overlay deliberately draws only the sanitized viewer
// projection, not the actor model or inaccessible terrain beneath a mark.
export function drawSubclassScoutRows(ctx,rows,project,cam,viewer){
 const width=cam.w,height=cam.h;
 ctx.save();ctx.font='11px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';
 let panels=0;
 for(const row of rows??[]){
  if(!Number.isFinite(row.x+row.y))continue;
  const q=project(row.x,row.y);if(!q||q.behind||!Number.isFinite(q.x+q.y))continue;
  const x=Math.max(14,Math.min(width-14,q.x)),y=Math.max(14,Math.min(height-14,q.y)),edge=Math.abs(x-q.x)>.5||Math.abs(y-q.y)>.5;
  if(row.kind==='ectoTrail'){if(edge)continue;ctx.fillStyle=row.fire?'#d499f5bd':'#8ce4d9a0';ctx.beginPath();ctx.arc(x,y,3.5,0,Math.PI*2);ctx.fill();continue;}
  if(row.kind==='track'){if(edge)continue;ctx.fillStyle=row.name==='Stone impression'?'#b0bad8bd':'#aa805dc4';ctx.beginPath();ctx.ellipse(x-2,y-2,2,4,-.35,0,Math.PI*2);ctx.ellipse(x+3,y+3,2,4,.35,0,Math.PI*2);ctx.fill();continue;}
  ctx.strokeStyle='#dbe1ff';ctx.fillStyle='#6875ae';ctx.lineWidth=1.6;
  ctx.beginPath();ctx.moveTo(x,y-6);ctx.lineTo(x+6,y);ctx.lineTo(x,y+6);ctx.lineTo(x-6,y);ctx.closePath();ctx.fill();ctx.stroke();
  const label=String(row.name??'Tracked target').slice(0,36)+' · '+Math.round(Math.hypot(row.x-viewer.x,row.y-viewer.y)*5)+' ft';
  const w=Math.min(width-12,Math.max(100,ctx.measureText(label).width+13)),left=Math.max(5,Math.min(width-w-5,x+10));
  const top=Math.max(6,Math.min(height-21,y-8));
  ctx.fillStyle='#171d2cdd';ctx.fillRect(left,top,w,18);ctx.fillStyle='#f1edff';ctx.fillText(label,left+6,top+9,w-12);
  if(row.weakSaves?.length&&!edge){const t='Weak saves: '+row.weakSaves.join(', '),ww=Math.min(width-12,Math.max(w,ctx.measureText(t).width+12));ctx.fillStyle='#171d2cdd';ctx.fillRect(left,top+19,ww,18);ctx.fillStyle='#e5b6ff';ctx.fillText(t,left+6,top+28,ww-12);}
  if(!row.stats||edge||panels>=3)continue;
  panels++;
  const st=row.stats,attrs=st.stats??{},values=['strength','perception','endurance','charisma','intelligence','agility','luck'].map(k=>k[0].toUpperCase()+':'+(attrs[k]??'–')).join(' ');
  const lines=['HP '+Math.round(st.hp)+'/'+Math.round(st.maxHp),'Stamina '+(st.stamina==null?'–':Math.round(st.stamina))+' · Mana '+(st.mana==null?'–':Math.round(st.mana)),values];
  if(st.statuses?.length)lines.push(st.statuses.join(', '));
  const boxW=Math.min(width-12,Math.max(w,...lines.map(t=>ctx.measureText(t).width+14))),boxH=lines.length*15+6;
  const lx=Math.max(5,Math.min(width-boxW-5,left)),ly=Math.max(5,Math.min(height-boxH-5,top+20));
  ctx.fillStyle='#171d2ce8';ctx.fillRect(lx,ly,boxW,boxH);ctx.strokeStyle='#8e9edc';ctx.strokeRect(lx+.5,ly+.5,boxW-1,boxH-1);
  ctx.fillStyle='#f1edff';lines.forEach((t,i)=>ctx.fillText(t,lx+6,ly+10+i*15,boxW-12));
 }
 ctx.restore();
}
