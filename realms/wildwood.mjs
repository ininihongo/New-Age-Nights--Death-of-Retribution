// Resource records keep the original integer tile ID. Roots carry fractional
// offsets within that ID, so procedural art, construction, and the authority
// agree exactly without requiring a spatial index or saving natural nodes.
export const STUMP_MATERIAL=10;
export const standingTimber=kind=>kind==='tree'||kind==='deadTree';
export const rootedTimber=kind=>kind==='stump'||kind==='deadStump';
export const fallenTimber=kind=>kind==='fallenTree';
export const woodyDebris=kind=>kind==='deadTree'||kind==='deadStump'||kind==='fallenTree';
export const timberKind=kind=>standingTimber(kind)||rootedTimber(kind)||fallenTimber(kind)||kind==='sapling';
export function continuousResourceRoot(rollU,rollV){
 return {offsetU:.215+rollU*.57,offsetV:.215+rollV*.57};
}
export function woodlandSuccession(base,allowed,wildType,scatter){
 if(!allowed)return base;
 if(base==='tree'){
  if(wildType<.025)return 'fallenTree';
  if(wildType<.055)return 'deadStump';
  if(wildType<.105)return 'deadTree';
 }else if(!base&&scatter>.991){
  if(wildType<.33)return 'fallenTree';
  if(wildType<.66)return 'deadStump';
  return 'deadTree';
 }
 return base;
}
