// Five deliberately different silhouettes, shared by sprites and models.
// The design index is identity; seasons, plant growth and LOD are presentation.
export const RESOURCE_DESIGNS=Object.freeze([
 Object.freeze({width:1.04,depth:.95,height:1.02,lean:0,side:0,blade:5,spread:1,rock:0,crown:0}),
 Object.freeze({width:1.26,depth:1.10,height:.79,lean:-.10,side:.023,blade:7,spread:1.30,rock:4,crown:1}),
 Object.freeze({width:.79,depth:.89,height:1.18,lean:.031,side:-.033,blade:4,spread:.72,rock:5,crown:2}),
 Object.freeze({width:1.04,depth:.82,height:.96,lean:.24,side:.041,blade:6,spread:1.16,rock:2,crown:3}),
 Object.freeze({width:1.13,depth:1.21,height:1.11,lean:-.18,side:-.029,blade:8,spread:1.05,rock:1,crown:4})
]);
export const validResourceDesign=v=>Number.isInteger(v)&&v>=0&&v<RESOURCE_DESIGNS.length;
export const resourceDesignFromRoll=roll=>Math.max(0,Math.min(4,Math.floor(roll*5)));
export function nextResourceDesign(previous,roll){
 if(!validResourceDesign(previous))return resourceDesignFromRoll(roll);
 const slot=Math.max(0,Math.min(3,Math.floor(roll*4)));
 return slot>=previous?slot+1:slot;
}
export function resourceDesignSeed(node,stage='standing'){
 const index=stage==='fallen'?node?.fallenDesign??node?.design:stage==='growth'?node?.nextDesign??node?.design:node?.design;
 return validResourceDesign(index)?(index+.5)/5:.5;
}
export const resourceDesignStyle=seed=>RESOURCE_DESIGNS[resourceDesignFromRoll(Number.isFinite(seed)?seed:.5)];
export const resourceBaseDesign=(kind,hasFruit)=>kind==='stump'||kind==='sapling'||kind==='bush'&&!hasFruit;
