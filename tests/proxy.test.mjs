import {test} from 'node:test';
import assert from 'node:assert/strict';
import {promises as fs} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {createSharingServer} from '../server/server.mjs';
async function fixture(t,options={}){
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'moodboard-proxy-'));
 const socket=net.createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;await new Promise(r=>socket.close(r));
 const origin='http://127.0.0.1:'+port,app=await createSharingServer({directory,origin,...options});await new Promise(r=>app.server.listen(port,'127.0.0.1',r));
 t.after(async()=>{await app.close();await fs.rm(directory,{recursive:true,force:true});});
 return async ip=>(await fetch(origin+'/api/login',{method:'POST',headers:{'Content-Type':'application/json',...(ip?{'X-Moodboard-Client-IP':ip}:{})},body:JSON.stringify({username:'nonexistent',password:'synthetic-invalid-password'})})).status;
}
test('Trusted proxy separates real client quotas and rejects missing or ambiguous IPs',async t=>{
 const request=await fixture(t,{trustedProxyIP:'::ffff:127.0.0.1'});
 assert.equal(await request(),403);assert.equal(await request('198.51.100.1, 198.51.100.2'),403);
 for(let i=0;i<30;i++)assert.equal(await request('198.51.100.1'),401);
 assert.equal(await request('198.51.100.1'),429);assert.equal(await request('198.51.100.2'),401);
});
test('Direct clients cannot evade throttling with a forged proxy header',async t=>{
 const request=await fixture(t,{trustedProxyIP:'192.0.2.10'});
 for(let i=0;i<30;i++)assert.equal(await request('198.51.100.'+(i+1)),401);
 assert.equal(await request('198.51.100.254'),429);
});
