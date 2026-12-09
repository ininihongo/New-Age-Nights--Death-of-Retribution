// This publisher signs only a prepared release bundle. It never loads or runs the game.
import { createHash, createPrivateKey, createPublicKey, sign, verify } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

export const CHANNEL='new-age-nights/windows-x64/host-preview-v1';
export const PUBLIC_KEY=createPublicKey({key:Buffer.from('MCowBQYDK2VwAyEA8OJzUXkfXJAGhwLQ9S01NKSsLajKJtwTTuBDvL8Y5Kw=','base64'),type:'spki',format:'der'});
export const FEED='on-going work/host-release-v2/feed';
export const INBOX='release-inbox';
const LIMIT=6*1024*1024, RAW_LIMIT=20*1024*1024, FILE_LIMIT=500;
const SHA=/^[a-f0-9]{64}$/;
const BASE64=/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
const PATH=/^(?:package\.json|(?:public|worker|drizzle|campaign)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:mjs|css|html|sql|json|md))$/;
const MUST=['package.json','worker/local-host.mjs','worker/build.mjs','public/realms/index.html','public/realms/ui.mjs','drizzle/0000_live.sql'];
const digest=b=>createHash('sha256').update(b).digest('hex');
const sequence=s=>Number.isSafeInteger(s)&&s>=27&&s<=999999;
function bounded(path,max) {
 const st=lstatSync(path);
 if(!st.isFile()||st.size<1||st.size>max)throw Error('Release file is missing, not regular, or too large.');
 return readFileSync(path);
}
export function validateBundle(manifest,zip) {
 if(!manifest||manifest.format!==1||manifest.channel!==CHANNEL||manifest.saveFormat!==1||
    !sequence(manifest.sequence)||!Number.isSafeInteger(manifest.size)||manifest.size<10||
    manifest.size>LIMIT||manifest.size!==zip.length||!SHA.test(manifest.sha256??'')||digest(zip)!==manifest.sha256)
   throw Error('Release bundle does not match the approved manifest.');
 const body=JSON.parse(gunzipSync(zip,{maxOutputLength:RAW_LIMIT}));
 if(body?.sequence!==manifest.sequence||!Array.isArray(body?.files)||body.files.length>FILE_LIMIT)
   throw Error('Invalid hosted game bundle.');
 const files=new Set();
 for(const entry of body.files){
  if(!Array.isArray(entry)||entry.length!==2)throw Error('Invalid bundle entry.');
  const [name,data]=entry;
  if(typeof name!=='string'||name.length>160||!PATH.test(name)||files.has(name.toLowerCase())||
     name.split('/').some(p=>/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(p))||
     typeof data!=='string'||!BASE64.test(data))
   throw Error('Invalid path or bytes in hosted game bundle.');
  files.add(name.toLowerCase());
 }
 const exact=new Map(body.files);
 if(MUST.some(name=>!exact.has(name)))throw Error('The hosted game bundle lacks required files.');
 const pkg=JSON.parse(Buffer.from(exact.get('package.json'),'base64').toString('utf8'));
 if(!pkg||Object.keys(pkg).length!==1||pkg.type!=='module')throw Error('Unexpected launcher package configuration.');
 return manifest;
}
export function inspect(root,key=PUBLIC_KEY) {
 const feed=join(root,FEED),inbox=join(root,INBOX);
 const current=JSON.parse(bounded(join(feed,'latest.json'),8192));
 if(!current||typeof current.body!=='string'||!/^[A-Za-z0-9_-]+$/.test(current.body)||
    typeof current.signature!=='string'||!/^[A-Za-z0-9_-]{86}$/.test(current.signature))
  throw Error('Malformed current update envelope.');
 const body=Buffer.from(current.body,'base64url'),sig=Buffer.from(current.signature,'base64url');
 if(!verify(null,body,key,sig))throw Error('Current update is not signed by the pinned publisher.');
 const live=JSON.parse(body);
 if(!sequence(live.sequence))throw Error('Current update has an invalid build number.');
 validateBundle(live,bounded(join(feed,'releases',live.sequence+'.json.gz'),LIMIT));
 const request=join(inbox,'request.json'),bundle=join(inbox,'host-candidate.json.gz');
 if(!existsSync(request)&&!existsSync(bundle))return {live,body,sig,feed,candidate:null};
 const wanted=JSON.parse(bounded(request,2048));
 if(!wanted||Object.keys(wanted).length!==2||!Object.hasOwn(wanted,'sequence')||!Object.hasOwn(wanted,'sha256')||
    !sequence(wanted.sequence)||wanted.sequence<=live.sequence||typeof wanted.sha256!=='string'||!SHA.test(wanted.sha256))
  throw Error('The inbox needs a strictly newer build and its SHA-256.');
 if(existsSync(join(feed,'releases',wanted.sequence+'.json.gz')))throw Error('Build already exists; never replace a numbered bundle.');
 const zip=bounded(bundle,LIMIT);
 const manifest=validateBundle({format:1,channel:CHANNEL,sequence:wanted.sequence,saveFormat:1,size:zip.length,sha256:wanted.sha256},zip);
 return {live,body,sig,feed,candidate:{manifest,zip}};
}
export function publish(root,pem,key=PUBLIC_KEY) {
 const checked=inspect(root,key);
 if(typeof pem!=='string'||!pem.trim())throw Error('The existing host-release signing secret is unavailable.');
 let signer;
 try{signer=createPrivateKey(pem.trim());}catch{throw Error('The host-release signing secret is not a valid private key.');}
 if(signer.asymmetricKeyType!=='ed25519'||!createPublicKey(signer).equals(key))
  throw Error('The host-release signing key does not match the installed launchers.');
 // Ed25519 is deterministic. Reproduce the live signature in memory with no write.
 if(!sign(null,checked.body,signer).equals(checked.sig))throw Error('The current release signature cannot be reproduced.');
 if(!checked.candidate)return {checkedBuild:checked.live.sequence,written:false};
 const {manifest,zip}=checked.candidate, body=Buffer.from(JSON.stringify(manifest));
 const signature=sign(null,body,signer);
 if(!verify(null,body,key,signature))throw Error('New signature did not verify.');
 mkdirSync(join(checked.feed,'releases'),{recursive:true});
 writeFileSync(join(checked.feed,'releases',manifest.sequence+'.json.gz'),zip,{flag:'wx'});
 // The CI job commits the numbered bytes and signed pointer together or neither.
 writeFileSync(join(checked.feed,'latest.json'),JSON.stringify({body:body.toString('base64url'),signature:signature.toString('base64url')})+'\n');
 return {checkedBuild:checked.live.sequence,signedBuild:manifest.sequence,written:true};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try {
  const mode=process.argv[2], root=resolve(process.argv[3]??'.');
  if(mode==='inspect'){
   const {live,candidate}=inspect(root);
   console.log(JSON.stringify({checkedBuild:live.sequence,candidateBuild:candidate?.manifest.sequence??null}));
  }else if(mode==='publish'){
   const pem=process.env.HOST_RELEASE_SIGNING_KEY;
   delete process.env.HOST_RELEASE_SIGNING_KEY;
   console.log(JSON.stringify(publish(root,pem)));
  }else throw Error('Expected inspect or publish.');
 }catch(e){ console.error(e instanceof SyntaxError ? 'Release data is not valid JSON.' : e.message);process.exitCode=1; }
}
