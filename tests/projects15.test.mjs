import {test} from 'node:test';
import assert from 'node:assert/strict';
import {promises as fs} from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
import {createSharingServer} from '../server/server.mjs';
const Local=createRequire(import.meta.url)('../src/local-core.js');
const fixture={projects:[{id:'project',title:'Synthetic deletion test',mode:'local'}],project:'project',active:'canvas',boards:[{id:'canvas',title:'Plan',parent:null,project:'project'}],nodes:{canvas:[{id:'note',type:'text',title:'Note',text:'Preserve this content',x:10,y:10,w:200}]},links:{canvas:[]}};
test('Trash revokes access, denies further media updates, survives restart and restores only to its owner; guests can leave',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'moodboard-trash15-'));let app=await createSharingServer({directory:dir,origin:'http://127.0.0.1:18967'});await new Promise(r=>app.server.listen(18967,'127.0.0.1',r));t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true});});
 async function api(route,token,method='GET',json,body){const res=await fetch(app.origin+route,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(json?{'Content-Type':'application/json'}:{})},body:json?JSON.stringify(json):body});return{status:res.status,value:res.headers.get('content-type')?.includes('json')?await res.json():null,res};}
 const owner=(await api('/api/setup',null,'POST',{token:app.setupToken,username:'owner15',email:'owner15@example.invalid',name:'Owner',password:'synthetic-owner15-password'})).value;
 const archive=await Local.makeArchive(fixture,null,async()=>null),p=(await api('/api/projects',owner.token,'POST',null,archive)).value,other=(await api('/api/projects',owner.token,'POST',null,archive)).value;
 const link=(await api('/api/projects/'+p.id+'/links',owner.token,'POST',{role:'edit'})).value;
 const guest=(await api('/api/register',null,'POST',{invite:new URL(link.link).hash.split('=')[1],username:'guest15',email:'guest15@example.invalid',name:'Guest',password:'synthetic-guest15-password'})).value;
 assert.equal((await api('/api/projects/'+p.id+'/trash',guest.token,'POST')).status,403);
 assert.equal((await api('/api/projects/'+p.id+'/leave',guest.token,'POST')).status,200);
 assert.equal((await api('/api/projects/'+p.id+'/archive',guest.token)).status,404);
 const invitation=(await api('/api/projects/'+p.id+'/links',owner.token,'POST',{role:'edit'})).value;
 await api('/api/project-links/accept',guest.token,'POST',{token:new URL(invitation.link).hash.split('=')[1]});
 assert.equal((await api('/api/projects/'+p.id+'/trash',owner.token,'POST')).status,200);
 assert.equal((await api('/api/projects/'+p.id+'/archive',guest.token)).status,404);
 assert.equal((await api('/api/projects/'+p.id+'/archive',owner.token)).status,404);
 assert.equal((await api('/api/projects/'+p.id+'/restore',guest.token,'POST')).status,404);
 let state=(await api('/api/state',owner.token)).value;assert(state.projects.find(x=>x.id===p.id).trashedAt);assert.equal(state.projects.find(x=>x.id===other.id).active,true);
 await app.close();app=await createSharingServer({directory:dir,origin:'http://127.0.0.1:18967'});await new Promise(r=>app.server.listen(18967,'127.0.0.1',r));
 assert.equal((await api('/api/projects/'+p.id+'/restore',owner.token,'POST')).status,200);state=(await api('/api/state',owner.token)).value;const restored=state.projects.find(x=>x.id===p.id);assert.equal(restored.active,false);assert.equal(restored.members.length,0);
 const read=await api('/api/projects/'+p.id+'/archive',owner.token);assert.equal(read.status,200);const loaded=await Local.readArchive(await read.res.blob());assert.equal(loaded.data.nodes.canvas[0].text,'Preserve this content');
 assert.equal((await api('/api/projects/'+p.id+'/archive',guest.token)).status,404);
});
test('PWA files have correct types and only an explicit extra client origin is allowed',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'moodboard-pwa15-'));const app=await createSharingServer({directory:dir,origin:'http://127.0.0.1:18968',clientOrigins:['https://moodboard.example.org']});await new Promise(r=>app.server.listen(18968,'127.0.0.1',r));t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true});});
 for(const [route,type] of [['/','text/html'],['/sw.js','text/javascript'],['/manifest.webmanifest','application/manifest+json'],['/icons/icon-192.png','image/png'],['/icons/icon-512.png','image/png']]){const res=await fetch(app.origin+route);assert.equal(res.status,200);assert(res.headers.get('content-type').includes(type));}
 const manifest=await(await fetch(app.origin+'/manifest.webmanifest')).json();assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,'/');assert.equal(manifest.icons.length,2);
 assert.equal((await fetch(app.origin+'/api/info',{headers:{Origin:'https://moodboard.example.org'}})).status,200);
 assert.equal((await fetch(app.origin+'/api/info',{headers:{Origin:'https://foreign.example'}})).status,403);
 assert.equal((await fetch(app.origin+'/server/server.mjs')).status,401);
});
