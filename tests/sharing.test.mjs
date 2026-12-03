import {test} from 'node:test';
import assert from 'node:assert/strict';
import {promises as fs} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {createSharingServer} from '../server/server.mjs';
const Local=createRequire(import.meta.url)('../src/local-core.js');
const run=promisify(execFile);
async function fixture(directory,extra={}){const socket=net.createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;await new Promise(r=>socket.close(r));const origin='http://127.0.0.1:'+port,app=await createSharingServer({directory,origin,maxArchive:1024*1024,quota:2*1024*1024,...extra});await new Promise(r=>app.server.listen(port,'127.0.0.1',r));return{...app,origin};}
const project=title=>({projects:[{id:'p',title,mode:'local'}],project:'p',active:'a',boards:[{id:'a',title:'Plan',parent:null,project:'p'}],nodes:{a:[{id:'n',type:'text',title:'Note',text:'Texte synthétique',x:0,y:0,w:200}]},links:{a:[]}});
test('Friendship, project acceptance, least privilege, revisions, revocation, restart and verified backup',async t=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'moodboard-share-test-'));let app=await fixture(path.join(directory,'data'));t.after(async()=>{await app.close();await fs.rm(directory,{recursive:true,force:true});});
 async function api(route,{token,method='GET',json,body,revision,headers={}}={}){const response=await fetch(app.origin+route,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(json?{'Content-Type':'application/json'}:{}),...(revision?{'If-Match':String(revision)}:{}),...headers},body:json?JSON.stringify(json):body});let value;if(response.headers.get('Content-Type')?.includes('json'))value=await response.json();return{response,value,status:response.status};}
 const credentials={username:'alice',email:'alice@example.invalid',name:'Alice',password:'synthetic-alice-password'};
 let result=await api('/api/setup',{method:'POST',json:{...credentials,token:app.setupToken}});assert.equal(result.status,201);const alice=result.value;
 assert.equal((await api('/api/setup',{method:'POST',json:{...credentials,token:'invalid'}})).status,409);
 assert.equal((await api('/api/state')).status,401);
 assert.equal((await api('/api/state',{token:alice.token,headers:{Origin:'https://foreign.example'}})).status,403);
 assert.equal((await api('/api/state',{token:alice.token,headers:{Origin:'null'}})).status,200);
 let invite=await api('/api/friend-invites',{method:'POST',token:alice.token,json:{}});const friendToken=new URL(invite.value.link).hash.slice('#mb-invite='.length);
 assert.equal((await api('/')).status,200); // GET does not accept the invitation.
 result=await api('/api/register',{method:'POST',json:{username:'bob',email:'bob@example.invalid',name:'Bob',password:'synthetic-bob-password',invite:friendToken}});assert.equal(result.status,201);const bob=result.value;
 assert.equal((await api('/api/register',{method:'POST',json:{username:'replay',email:'replay@example.invalid',name:'Replay',password:'synthetic-replay-password',invite:friendToken}})).status,410);
 assert.equal((await api('/api/state',{token:bob.token})).value.friends[0].id,alice.user.id);
 assert.equal((await api('/api/state',{token:bob.token})).value.projects.length,0);
 const cancelled=await api('/api/friend-invites',{method:'POST',token:alice.token,json:{}});await api('/api/invites/'+cancelled.value.id,{method:'DELETE',token:alice.token});assert.equal((await api('/api/register',{method:'POST',json:{username:'blocked',email:'blocked@example.invalid',name:'Blocked',password:'synthetic-blocked-password',invite:new URL(cancelled.value.link).hash.slice(11)}})).status,410);
 const third=await api('/api/friend-invites',{method:'POST',token:alice.token,json:{}});const carol=(await api('/api/register',{method:'POST',json:{username:'carol',email:'carol@example.invalid',name:'Carol',password:'synthetic-carol-password',invite:new URL(third.value.link).hash.slice(11)}})).value;
 const bytes=Uint8Array.from({length:4096},(_,i)=>i%251),blob=new Blob([bytes],{type:'application/pdf'}),id=await Local.sha256(blob),data=project('Projet partagé');data.nodes.a.push({id:'pdf',type:'document',assetId:id,fileName:'fixture.pdf',x:40,y:40,w:200});
 const videoBytes=await fs.readFile(new URL('./video-fixture.mp4',import.meta.url)),videoBlob=new Blob([videoBytes],{type:'video/mp4'}),videoId=await Local.sha256(videoBlob);data.nodes.a.push({id:'video',type:'video',assetId:videoId,fileName:'video-fixture.mp4',x:10,y:10,w:320,h:300});
 const archive=await Local.makeArchive(data,null,async key=>key===id?{id,blob,name:'fixture.pdf',mime:'application/pdf'}:{id:videoId,blob:videoBlob,name:'video-fixture.mp4',mime:'video/mp4'});
 result=await api('/api/projects',{token:alice.token,method:'POST',body:archive});assert.equal(result.status,201);const remote=result.value;
 assert.equal((await api('/api/projects/'+remote.id+'/archive',{token:bob.token})).status,404);
 assert.equal((await api('/api/projects/'+remote.id+'/invites',{token:alice.token,method:'POST',json:{friendId:bob.user.id,role:'read'}})).status,201);
 let pending=(await api('/api/state',{token:bob.token})).value.invites.find(i=>i.kind==='project');
 assert.equal((await api('/api/project-invites/'+pending.id+'/accept',{token:carol.token,method:'POST'})).status,410);
 assert.equal((await api('/api/project-invites/'+pending.id+'/accept',{token:bob.token,method:'POST'})).status,200);
 result=await api('/api/projects/'+remote.id+'/archive',{token:bob.token});assert.equal(result.status,200);const loaded=await Local.readArchive(await result.response.blob());assert.deepEqual(new Uint8Array(await loaded.assets.get(id).blob.arrayBuffer()),bytes);assert.deepEqual(Buffer.from(await loaded.assets.get(videoId).blob.arrayBuffer()),videoBytes);
 assert.equal((await api('/api/projects/'+remote.id+'/archive',{token:bob.token,method:'PUT',body:archive,revision:1})).status,403);
 assert.equal((await api('/api/projects/'+remote.id+'/archive',{token:carol.token})).status,404);
 assert.equal((await api('/api/projects/'+remote.id+'/archive',{token:alice.token,method:'PUT',body:new Blob(['bad']),revision:1})).status,400);
 const v2=await Local.makeArchive(project('Version 2'),null,async()=>null);assert.equal((await api('/api/projects/'+remote.id+'/archive',{token:alice.token,method:'PUT',body:v2,revision:1})).value.revision,2);
 const simultaneous=await Promise.all([1,2].map(()=>api('/api/projects/'+remote.id+'/archive',{token:alice.token,method:'PUT',body:v2,revision:2})));assert.equal(simultaneous.filter(x=>x.status===200).length,1);assert(simultaneous.some(x=>[409,429].includes(x.status)),'The second concurrent upload must be refused by revision or upload throttling');
 await api('/api/projects/'+remote.id+'/invites',{token:alice.token,method:'POST',json:{friendId:bob.user.id,role:'edit'}});pending=(await api('/api/state',{token:bob.token})).value.invites.find(i=>i.kind==='project');await api('/api/project-invites/'+pending.id+'/accept',{token:bob.token,method:'POST'});
 assert.equal((await api('/api/projects/'+remote.id+'/archive',{token:bob.token,method:'PUT',body:v2,revision:2})).status,409);
 assert.equal((await api('/api/projects/'+remote.id+'/archive',{token:bob.token,method:'PUT',body:v2,revision:3})).value.revision,4);
 await api('/api/projects/'+remote.id+'/members/'+bob.user.id,{token:alice.token,method:'DELETE'});assert.equal((await api('/api/projects/'+remote.id+'/archive',{token:bob.token})).status,404);
 assert.equal((await api('/api/projects/'+remote.id+'/archive',{token:bob.token,method:'PUT',body:v2,revision:4})).status,404);
 assert.equal((await api('/api/projects',{token:alice.token,method:'POST',body:Buffer.alloc(1024*1024+1)})).status,413);
 await assert.rejects(createSharingServer({directory:app.directory,origin:app.origin}),/déjà utilisé/);
 const raw=await fs.readFile(path.join(app.directory,'state.json'),'utf8');assert(!raw.includes(alice.token));assert(!raw.includes(bob.token));assert(!raw.includes(credentials.password));assert.equal(JSON.parse(raw).projects[0].versions.length,4);
 const backup=path.join(directory,'backup');await run(process.execPath,[fileURLToPath(new URL('../server/backup.mjs',import.meta.url)),app.directory,backup]);const saved=JSON.parse(await fs.readFile(path.join(backup,'state.json'),'utf8'));assert.equal(saved.sessions.length,0);assert.equal(saved.projects[0].versions.length,4);
 const activeDir=app.directory;await app.close();app=await fixture(activeDir);assert.equal((await api('/api/state',{token:alice.token})).status,200);
 assert.equal((await api('/api/logout',{token:bob.token,method:'POST'})).status,200);assert.equal((await api('/api/state',{token:bob.token})).status,401);
 await api('/api/projects/'+remote.id,{token:alice.token,method:'DELETE'});assert.equal((await api('/api/state',{token:alice.token})).value.projects[0].active,false);
 await app.close();app=await fixture(backup);assert.equal((await api('/api/state',{token:alice.token})).status,401);const login=await api('/api/login',{method:'POST',json:credentials});assert.equal(login.status,200);assert.equal((await api('/api/state',{token:login.value.token})).value.projects[0].revision,4);
});

test('Project links give only the chosen access after explicit acceptance, and enforce revocation',async t=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'moodboard-project-link-'));const app=await fixture(path.join(directory,'data'));t.after(async()=>{await app.close();await fs.rm(directory,{recursive:true,force:true});});
 async function api(route,{token,method='GET',json,body}={}){const r=await fetch(app.origin+route,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(json?{'Content-Type':'application/json'}:{})},body:json?JSON.stringify(json):body});return {status:r.status,value:r.headers.get('Content-Type')?.includes('json')?await r.json():null};}
 const owner=(await api('/api/setup',{method:'POST',json:{token:app.setupToken,username:'owner',email:'owner@example.invalid',name:'Owner',password:'synthetic-owner-password'}})).value;
 const archive=await Local.makeArchive(project('Only this project'),null,async()=>null);
 const first=(await api('/api/projects',{method:'POST',token:owner.token,body:archive})).value;
 const second=(await api('/api/projects',{method:'POST',token:owner.token,body:archive})).value;
 const created=await api('/api/projects/'+first.id+'/links',{method:'POST',token:owner.token,json:{role:'read'}});assert.equal(created.status,201);const token=new URL(created.value.link).hash.split('=')[1];
 assert.equal((await api('/api/projects/'+first.id+'/links',{method:'POST',token:owner.token,json:{role:'owner'}})).status,400);
 assert.equal((await api('/')).status,200);
 const joined=await api('/api/register',{method:'POST',json:{username:'guest',email:'guest@example.invalid',name:'Guest',password:'synthetic-guest-password',invite:token}});assert.equal(joined.status,201);const guest=joined.value;
 const state=(await api('/api/state',{token:guest.token})).value;assert.equal(state.projects.length,1);assert.equal(state.projects[0].id,first.id);assert.equal(state.projects[0].role,'read');assert.equal(state.friends.length,1);
 assert.equal((await api('/api/projects/'+second.id+'/archive',{token:guest.token})).status,404);
 assert.equal((await api('/api/projects/'+first.id+'/archive',{token:guest.token,method:'PUT',body:archive})).status,403);
 assert.equal((await api('/api/projects/'+first.id+'/links',{token:guest.token,method:'POST',json:{role:'edit'}})).status,403);
 assert.equal((await api('/api/register',{method:'POST',json:{username:'replay',email:'replay@example.invalid',name:'Replay',password:'synthetic-replay-password',invite:token}})).status,410);
 const another=(await api('/api/projects/'+second.id+'/links',{token:owner.token,method:'POST',json:{role:'edit'}})).value;
 assert.equal((await api('/api/project-links/accept',{token:guest.token,method:'POST',json:{token:new URL(another.link).hash.split('=')[1]}})).status,200);
 assert.equal((await api('/api/state',{token:guest.token})).value.projects.find(p=>p.id===second.id).role,'edit');
 const revoked=(await api('/api/projects/'+first.id+'/links',{token:owner.token,method:'POST',json:{role:'edit'}})).value;
 await api('/api/invites/'+revoked.id,{token:owner.token,method:'DELETE'});assert.equal((await api('/api/project-links/accept',{token:guest.token,method:'POST',json:{token:new URL(revoked.link).hash.split('=')[1]}})).status,410);
 const stopped=(await api('/api/projects/'+first.id+'/links',{token:owner.token,method:'POST',json:{role:'read'}})).value;
 await api('/api/projects/'+first.id,{token:owner.token,method:'DELETE'});assert.equal((await api('/api/register',{method:'POST',json:{username:'blocked',email:'blocked@example.invalid',name:'Blocked',password:'synthetic-blocked-password',invite:new URL(stopped.link).hash.split('=')[1]}})).status,410);
 assert.equal((await api('/api/state',{token:owner.token})).value.friends.length,1);
});

test('Profiles preserve identity, hide email from participants and bind an invitation to its recipient',async t=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'moodboard-profile-'));const app=await fixture(path.join(directory,'data'));t.after(async()=>{await app.close();await fs.rm(directory,{recursive:true,force:true});});
 async function api(route,{token,method='GET',json,body}={}){const r=await fetch(app.origin+route,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(json?{'Content-Type':'application/json'}:{})},body:json?JSON.stringify(json):body});return {status:r.status,value:await r.json()};}
 const setup={token:app.setupToken,username:'profile-owner',name:'Owner',password:'synthetic-profile-password'};
 assert.equal((await api('/api/setup',{method:'POST',json:setup})).status,400);
 const owner=(await api('/api/setup',{method:'POST',json:{...setup,email:'Owner@Example.Invalid'}})).value;
 assert.equal(owner.user.email,'owner@example.invalid');assert.equal(owner.user.admin,true);
 const shared=(await api('/api/projects',{token:owner.token,method:'POST',body:await Local.makeArchive(project('Profile test'),null,async()=>null)})).value;
 const link=(await api('/api/projects/'+shared.id+'/links',{token:owner.token,method:'POST',json:{role:'edit',email:'guest@example.invalid'}})).value,invite=new URL(link.link).hash.split('=')[1];
 const registration={invite,username:'profile-guest',name:'Guest',password:'synthetic-guest-password'};
 assert.equal((await api('/api/register',{method:'POST',json:{...registration,email:'wrong@example.invalid'}})).status,403);
 const guest=(await api('/api/register',{method:'POST',json:{...registration,email:'guest@example.invalid'}})).value;assert(guest.token);
 const avatar='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXhQAAAAASUVORK5CYII=';
 const profile={name:'Owner Renamed',username:'owner-new',email:'owner-new@example.invalid',avatar};
 assert.equal((await api('/api/profile',{method:'PUT',json:profile})).status,401);
 assert.equal((await api('/api/profile',{token:owner.token,method:'PUT',json:{...profile,avatar:'data:image/svg+xml;base64,PHN2Zz4='}})).status,400);
 assert.equal((await api('/api/profile',{token:owner.token,method:'PUT',json:{...profile,email:'guest@example.invalid'}})).status,409);
 const changed=await api('/api/profile',{token:owner.token,method:'PUT',json:profile});assert.equal(changed.status,200);assert.equal(changed.value.id,owner.user.id);assert.equal(changed.value.avatar,avatar);
 const other=(await api('/api/state',{token:guest.token})).value;assert.equal(other.projects[0].owner.name,profile.name);assert.equal(other.projects[0].owner.avatar,avatar);assert(!JSON.stringify(other).includes(profile.email));assert(!JSON.stringify(other.friends).includes('admin'));
 assert.equal((await api('/api/state',{token:owner.token})).value.user.email,profile.email);
 assert.equal((await api('/api/login',{method:'POST',json:{username:profile.username,password:setup.password}})).status,200);
 const removed=await api('/api/profile',{token:owner.token,method:'PUT',json:{...profile,avatar:null}});assert(!removed.value.avatar);
 const friend=(await api('/api/friend-invites',{token:owner.token,method:'POST',json:{}})).value;
 assert.equal((await api('/api/register',{method:'POST',json:{...registration,username:'unique-user',email:'guest@example.invalid',invite:new URL(friend.link).hash.split('=')[1]}})).status,409);
});

test('Server sends only scoped invitations, keeps SMTP private and revokes failed deliveries',async t=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'moodboard-mail-')),messages=[];let failSend=false;const app=await fixture(path.join(directory,'data'),{mailerFactory:()=>({verify:async()=>true,sendMail:async message=>{messages.push(message);if(failSend)throw Error('synthetic private SMTP error');return {accepted:[message.to]};},close(){}})});t.after(async()=>{await app.close();await fs.rm(directory,{recursive:true,force:true});});
 async function api(route,{token,method='GET',json,body}={}){const r=await fetch(app.origin+route,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(json?{'Content-Type':'application/json'}:{})},body:json?JSON.stringify(json):body});return {status:r.status,value:await r.json()};}
 const owner=(await api('/api/setup',{method:'POST',json:{token:app.setupToken,username:'mail-owner',name:'Owner',email:'owner@example.invalid',password:'synthetic-mail-password'}})).value;
 const shared=(await api('/api/projects',{token:owner.token,method:'POST',body:await Local.makeArchive(project('Mail test'),null,async()=>null)})).value;
 assert.equal((await api('/api/mail')).status,401);
 assert.equal((await api('/api/projects/'+shared.id+'/emails',{token:owner.token,method:'POST',json:{email:'guest@example.invalid',role:'edit'}})).status,409);
 const smtp={host:'smtp.example.invalid',port:465,secure:true,username:'sender@example.invalid',password:'synthetic-smtp-password',from:'sender@example.invalid'};
 const configured=await api('/api/mail',{token:owner.token,method:'PUT',json:smtp});assert.equal(configured.status,200);assert.equal(configured.value.configured,true);assert(!JSON.stringify(configured).includes(smtp.password));assert.equal(messages.length,0);
 assert.equal((await api('/api/mail',{token:owner.token,method:'PUT',json:{...smtp,password:''}})).status,200);
 assert.equal((await api('/api/projects/'+shared.id+'/emails',{token:owner.token,method:'POST',json:{email:'guest@example.invalid',role:'edit',text:'must be ignored',attachments:[{path:'/etc/passwd'}]}})).status,201);assert.equal(messages.length,1);assert(!messages[0].attachments);assert(!messages[0].text.includes('must be ignored'));assert(messages[0].disableFileAccess);assert(messages[0].disableUrlAccess);
 const invite=messages[0].text.match(/#mb-project-invite=([A-Za-z0-9_-]{43})/)[1];
 const guest=(await api('/api/register',{method:'POST',json:{invite,username:'mail-guest',name:'Guest',email:'guest@example.invalid',password:'synthetic-guest-password'}})).value;
 assert.equal((await api('/api/mail',{token:guest.token,method:'PUT',json:smtp})).status,403);assert.equal((await api('/api/mail',{token:guest.token,method:'DELETE'})).status,403);assert.deepEqual((await api('/api/mail',{token:guest.token})).value,{configured:true,from:smtp.from});
 assert.equal((await api('/api/projects/'+shared.id+'/emails',{token:guest.token,method:'POST',json:{email:'third@example.invalid',role:'read'}})).status,403);
 failSend=true;const failed=await api('/api/projects/'+shared.id+'/emails',{token:owner.token,method:'POST',json:{email:'other@example.invalid',role:'read'}});assert.equal(failed.status,502);assert(!JSON.stringify(failed).includes('private SMTP error'));
 const failedToken=messages[1].text.match(/#mb-project-invite=([A-Za-z0-9_-]{43})/)[1];assert.equal((await api('/api/project-links/accept',{token:guest.token,method:'POST',json:{token:failedToken}})).status,410);
 const backup=path.join(directory,'backup');await run(process.execPath,[fileURLToPath(new URL('../server/backup.mjs',import.meta.url)),app.directory,backup]);assert.equal(JSON.parse(await fs.readFile(path.join(backup,'smtp.json'),'utf8')).password,smtp.password);assert.equal((await fs.stat(path.join(app.directory,'smtp.json'))).mode&0o777,0o600);
 assert.equal((await api('/api/mail',{token:owner.token,method:'DELETE'})).value.configured,false);
});
