import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve,dirname,posix} from 'node:path';

const root=resolve(process.argv[2]??'docs');
const get=p=>readFileSync(resolve(root,p));
const source=get('sw.js').toString('utf8');
const raw=source.match(/^const FILES=(.*);$/m)?.[1];
assert(raw,'service worker manifest missing');
const entries=JSON.parse(raw),assets=new Map(entries);
assert.equal(entries.length,assets.size,'no duplicate paths in cache manifest');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
assert.equal(source.match(/^const CACHE="([^"]+)";$/m)?.[1],sha(raw).slice(0,20),'asset manifest has its own cache version');

for(const [p,hash] of entries)assert.equal(hash,sha(get(p)),p+' has exact released bytes');
for(const path of ['realms/battle-plan.mjs','realms/battle-plan-ui.mjs','realms/battle-plan-ui.css','realms/war-camp.mjs','realms/war-ranks.mjs','realms/war-post.mjs','realms/war-post-ui.mjs'])
 assert(assets.has(path),path+' is cached');
const html=get('index.html').toString('utf8');
const references=[...html.matchAll(/(?:src|href)="\.\/([^"]+\.(?:js|mjs|css))"/g)].map(x=>x[1]);
for(const path of references)assert(assets.has(path),'offline HTML reference '+path);
for(const [path] of entries)
 if(path.endsWith('.mjs')){
  const module=get(path).toString('utf8');
  for(const match of module.matchAll(/(?:from\s*|import\s*\()(['"])(\.\.?\/[^'"]+\.(?:js|mjs))\1/g)){
   const relative=posix.normalize(posix.join(dirname(path),match[2]));
   assert(assets.has(relative),path+' imports uncached '+relative);
  }
 }
console.log('PASS exact service-worker hash manifest and offline dependency closure for command table, camp, faction rank and Posthouse.');
