import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash, generateKeyPairSync, sign, verify } from 'node:crypto';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { FEED, INBOX, CHANNEL, inspect, publish, validateBundle } from './sign-host-feed.mjs';

const hash=b=>createHash('sha256').update(b).digest('hex');
const key=generateKeyPairSync('ed25519');
const pem=key.privateKey.export({format:'pem',type:'pkcs8'});
const payload=(sequence,extra=[])=>gzipSync(JSON.stringify({sequence,files:[
 ['package.json',Buffer.from('{"type":"module"}').toString('base64')],
 ...['worker/local-host.mjs','worker/build.mjs','public/realms/index.html','public/realms/ui.mjs','drizzle/0000_live.sql'].map(name=>[name,'ZGF0YQ==']),
 ...extra]}));
const meta=(zip,sequence)=>({format:1,channel:CHANNEL,sequence,saveFormat:1,size:zip.length,sha256:hash(zip)});
function setup(t){
 const root=mkdtempSync(join(tmpdir(),'nan-release-test-')), feed=join(root,FEED);
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 mkdirSync(join(feed,'releases'),{recursive:true});
 mkdirSync(join(root,INBOX));
 const zip=payload(175), body=Buffer.from(JSON.stringify(meta(zip,175)));
 const previous=JSON.stringify({body:body.toString('base64url'),signature:sign(null,body,pem).toString('base64url')})+'\n';
 writeFileSync(join(feed,'latest.json'),previous);
 writeFileSync(join(feed,'releases','175.json.gz'),zip);
 function candidate(sequence,bytes=payload(sequence),sha=hash(bytes)){
  writeFileSync(join(root,INBOX,'host-candidate.json.gz'),bytes);
  writeFileSync(join(root,INBOX,'request.json'),JSON.stringify({sequence,sha256:sha}));
 }
 return {root,feed,candidate,previous};
}
test('production-key check mode leaves the feed alone',t=>{
 const {root,feed,previous}=setup(t);
 assert.deepEqual(publish(root,pem,key.publicKey),{checkedBuild:175,written:false});
 assert.equal(readFileSync(join(feed,'latest.json'),'utf8'),previous);
});
test('a newer checked bundle is byte-identical in the signed feed',t=>{
 const {root,feed,candidate}=setup(t);
 const intended=payload(176);candidate(176,intended);
 assert.equal(inspect(root,key.publicKey).candidate.manifest.sequence,176);
 assert.deepEqual(publish(root,pem,key.publicKey),{checkedBuild:175,signedBuild:176,written:true});
 const e=JSON.parse(readFileSync(join(feed,'latest.json'))), body=Buffer.from(e.body,'base64url');
 assert(verify(null,body,key.publicKey,Buffer.from(e.signature,'base64url')));
 assert.equal(JSON.parse(body).sequence,176);
 assert.deepEqual(readFileSync(join(feed,'releases','176.json.gz')),intended);
});
test('bad digest, wrong key and downgrade leave the feed alone',t=>{
 const {root,feed,candidate,previous}=setup(t);
 candidate(176,payload(176),'0'.repeat(64));assert.throws(()=>publish(root,pem,key.publicKey),/does not match/);
 candidate(175);assert.throws(()=>publish(root,pem,key.publicKey),/strictly newer/);
 candidate(176,payload(176));assert.throws(()=>publish(root,generateKeyPairSync('ed25519').privateKey.export({format:'pem',type:'pkcs8'}),key.publicKey),/does not match/);
 assert.equal(readFileSync(join(feed,'latest.json'),'utf8'),previous);
});
test('bundle must have safe, unique paths and match the build number',()=>{
 const b=payload(176);
 assert.throws(()=>validateBundle(meta(b,177),b),/Invalid hosted game bundle/);
 const dup=payload(176,[['Worker/local-host.mjs','ZGF0YQ==']]);
 assert.throws(()=>validateBundle(meta(dup,176),dup),/Invalid path/);
});
