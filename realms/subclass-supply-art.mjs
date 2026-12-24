// A small strapped wooden supply parcel. One geometry at every height,
// including the actual landed cargo; it never reveals the contents in flight.
export function addSupplyParcelModel(mesh,row,h){
 const x=row.x,y=row.y,a=.28+(Number.isFinite(row.angle)?row.angle:0);
 mesh.box(x,y,h+.15,.42,.34,.30,'#99714a',a);
 mesh.box(x,y,h+.31,.45,.37,.045,'#c69d63',a);
 for(const z of [.07,.25])mesh.box(x,y,h+z,.44,.36,.045,'#6e5138',a);
 for(const u of [-.11,.11])mesh.box(x+Math.cos(a)*u,y+Math.sin(a)*u,h+.337,.044,.38,.025,'#b7a077',a);
}
export function drawSupplyParcel(ctx,x,y,z,h=0){
 const r=Math.max(2.6,z*.21),v=y-h*z*.68;
 ctx.save();
 ctx.fillStyle='#2d271c55';ctx.beginPath();ctx.ellipse(x,y,r,r*.45,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#a0784c';ctx.fillRect(x-r,v-r*.45,r*2,r*1.05);
 ctx.fillStyle='#c6a171';ctx.fillRect(x-r*1.04,v-r*.6,r*2.08,r*.28);
 ctx.fillStyle='#69513a';for(const xx of [x-r*.60,x+r*.45])ctx.fillRect(xx,v-r*.55,r*.19,r*1.17);
 ctx.restore();
}
