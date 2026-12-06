import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
const ui=readFileSync(join(resolve(process.argv[2]),'ui.mjs'),'utf8');
function extract(name){
 const begin=ui.indexOf('function '+name+'(');
 assert(begin>=0,'Missing input handler '+name);
 const end=ui.indexOf('\n}',begin);
 assert(end>begin,'Cannot extract '+name);
 return ui.slice(begin,end+2);
}
const init=new Function(`
 const NO=()=>{},YES=()=>true;
 const values=[],notices=[],capture=[];
 const p={id:'p2',role:2,hp:100,x:8,y:8,weapon:'quarterstaff'};
 const s={combatRules:2,foes:{orc:{id:'orc',hp:25,x:9,y:8}},buildings:{},ballistae:{}};
 const tree={sel:'node',kind:'tree',id:'9,8',x:9,y:8};
 const foe={sel:'enemy',id:'orc',x:9,y:8};
 let pick=null,selected=null,drag=null,placing=null,guardKey=false,localAim,pointer,localPose;
 let touchInspect=false,pan=false,army=null,rotatingPlacement=null,firstUnlocked=false;
 const cam={fp:null},mode='solo',me=()=>p,layoutEditor={active:()=>false,key:()=>false};
 const canvas={getBoundingClientRect:()=>({left:0,right:100,top:0,bottom:100}),focus:NO,setPointerCapture:NO};
 const $=id=>({open:false,hidden:true}),updateMouseAim=NO,hud=NO,hint=t=>notices.push(t);
 const screen=()=>({x:9,y:8}),targetAt=()=>pick,targetNow=()=>selected;
 const action=a=>{values.push(a);return Promise.resolve(true);};
 const dropBodyWithAttack=()=>p.bodyCarry?(values.push({action:'dropCorpse'}),true):false;
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),lookingAround=()=>({eye:p,aim:[1,0]});
 const frontActor=()=>pick===foe?foe:null,nearbyResources=()=>[],houseLevel=()=>0,canGather=YES,
       fogShown=YES,explored=YES,gatherClick=(n,aim)=>action({action:'gather',target:n.id,aim}),
       useSelected=()=>capture.push(selected),nextMove=NO;
 const REALM_SPELLS={ember:{}},WEAPONS={quarterstaff:{line:'melee'},wand:{line:'magic'}};
 const revealFirst={reset:NO,key:()=>false};
 ${['mapPress','primaryCombat','primaryAction','mapRelease'].map(extract).join('\n')}
 async ${extract('attack')}
 ${extract('keydown')}
 const event=(props={})=>({clientX:30,clientY:30,button:0,pointerType:'mouse',preventDefault:NO,target:{tagName:'CANVAS'},...props});
 return {tree,foe,p,s,values,notices,capture,selected:()=>selected,
  click(target=null,props={}){pick=target;const e=event(props);mapPress(e);mapRelease(e);},
  press(target=null){pick=target;mapPress(event());},
  tap(target){pick=target;drag={button:0,directTap:true};mapRelease(event({pointerType:'touch'}));},
  pad(target){pick=target;primaryAction(target);},
  space(){keydown(event({key:' ',code:'Space'}));}
 };
`);
const w=init(),last=()=>w.values.at(-1)?.action;
w.press(w.foe);assert.equal(w.values.length,0,'left press does not trigger the historical immediate attack');
w.click(w.foe);assert.equal(w.selected(),w.foe);assert.equal(w.values.length,0);
w.click();assert.equal(w.values.length,0,'left-clicking an empty tile cannot swing');
w.p.bodyCarry=true;w.click();assert.equal(w.values.length,0,'clicking to select does not drop a carried body');
w.space();assert.equal(last(),'dropCorpse');delete w.p.bodyCarry;
w.click({sel:'building',id:'house'});assert.equal(w.capture.at(-1)?.id,'house');
w.click(w.tree);assert.equal(last(),'gather');assert.equal(w.values.at(-1).target,'9,8');
w.space();assert.equal(last(),'attack');
w.p.readySpell='ember';w.p.learnedSpells=['ember'];w.p.weapon='wand';
const beforeCast=w.values.length;w.click();assert.equal(w.values.length,beforeCast,'no mouse cast with a readied spell');
w.space();assert.equal(last(),'spell');assert.equal(w.values.at(-1).spell,'ember');
w.p.weapon='quarterstaff';w.space();assert.equal(last(),'attack','remembering a spell while wielding melee does not stop ordinary attacks');
w.p.weapon='wand';w.s.ballistae.aimed={role:2,aim:true,x:8.5,y:8};w.space();assert.equal(last(),'attack','Space fires a nearby aimed ballista before a readied spell');
delete w.s.ballistae.aimed;
w.p.weapon='quarterstaff';delete w.p.readySpell;
w.tap(w.foe);assert.equal(last(),'attack');assert.deepEqual(w.values.at(-1).aim,[1,0]);
w.pad(w.foe);assert.equal(last(),'attack');
console.log('PASS desktop keyboard, gather/selection, carrying, readied spells, ballista priority, and retained touch/controller attacks.');
