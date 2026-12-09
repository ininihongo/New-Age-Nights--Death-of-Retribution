import {hexKey,terrainHex} from './hex-grid.mjs';

// Roads are material replacements in the ordinary fine-earth column. A
// road record never changes the bed height or allocates a layer of its own.
export const WORKED_ROAD_PACE=1.20;
export const WORKED_ROAD_INK='#8b7356';
export const workedRoadLayer=(column,level)=>
 column?.roadLayers?.[level]===true&&(column.cuts?.[level]??0)<100;
export function workedRoadHex(s,q,r){
 const column=s.fineEarth?.[hexKey(q,r)];
 return workedRoadLayer(column,column?.n??0);
}
export function workedRoadAt(s,x,y){
 return !!s.fineEarth&&workedRoadHex(s,...terrainHex(x,y));
}
export function roadLayerRecord(column,level){
 return {...column,roadLayers:{...column.roadLayers,[level]:true}};
}
export function removeRoadLayer(column,level){
 if(column.roadLayers?.[level]!==true)return;
 const layers={...column.roadLayers};delete layers[level];
 if(Object.keys(layers).length)column.roadLayers=layers;
 else delete column.roadLayers;
}
export function validRoadLayers(column,limit){
 const rows=column.roadLayers;
 return rows===undefined||!!rows&&typeof rows==='object'&&!Array.isArray(rows)&&
  Object.entries(rows).every(([level,value])=>/^-?\d+$/.test(level)&&Math.abs(Number(level))<=limit&&
   Number(level)<=(column.n??0)&&value===true&&(column.cuts?.[level]??0)<100);
}
