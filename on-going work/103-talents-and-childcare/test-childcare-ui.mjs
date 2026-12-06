import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {join} from 'node:path';
for(const root of process.argv.slice(2)){
 const source=readFileSync(join(root,'ui.mjs'),'utf8');
 const ui=source.slice(source.indexOf('function childCarePanel('),source.indexOf('function residentTalents('));
 assert(ui.includes('function sitterMenu('));
 assert.match(source,/choice:a.choice,job:a.job,\.\.\.\(a.parent\?\{parent:a.parent\}:\{\}\),\.\.\.\(a.child\?\{child:a.child\}:\{\}\)/);
 let care={follow:'father',father:true,mother:true,sitter:'Rosa',status:'On the way to school',food:66.8,water:52};
 const p={pack:{gold:20}},n={id:'child',name:'Tess'};
 const v={s:{people:{worker:{name:'Rosa'}}},p,n,childcareOptions:()=>care,
  esc:t=>String(t).replace(/</g,'&lt;'),
  choice:(label,id,action,extra)=>JSON.stringify({label:String(label).replace(/</g,'&lt;'),id,action,extra}),
  button:(label,extra)=>JSON.stringify({label,extra})};
 const paint=(snippet,extra={})=>runInNewContext(ui+'\n'+snippet,{...v,...extra});
 const panel=paint('childCarePanel(p,n)');
 assert.match(panel,/Go see your father/);assert.match(panel,/Go see your mother/);
 assert.match(panel,/Babysitter: Rosa/);assert.match(panel,/Food 67% · Water 52%/);
 assert.match(panel,/Cancel babysitting/);
 const summary=paint('childCarePanel(p,n,true)');assert(!summary.includes('Cancel babysitting')&&summary.includes('Water 52%'));
 const c={id:n.id,name:'<script>',active:false};
 const q={favor:70,required:40,cost:10,children:[c]};
 const sitter=paint('sitterMenu(s.people.worker,p,q)',{q});
 assert.match(sitter,/10 gold per day/);assert.match(sitter,/"action":"babysit"/);
 assert(!sitter.includes('<script>'));
 const refused=paint('sitterMenu(s.people.worker,p,q)',{q:{...q,favor:39}});
 assert.match(refused,/Needs 40 favor/);assert(!refused.includes('"action":"babysit"'));
 care=null;assert.equal(paint('childCarePanel(p,n)'),'');
}
console.log('PASS childcare menu: both parent choices, private needs and cancel, favor and gold gates, and filtered display.');
