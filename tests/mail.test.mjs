import {test} from 'node:test';
import assert from 'node:assert/strict';
import tls from 'node:tls';
import net from 'node:net';
import {promises as fs} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createMailer,mailConfig,invitationMessage} from '../server/mail.mjs';
const run=promisify(execFile);
test('SMTP uses verified TLS, authenticates, sends one invitation and refuses plaintext',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'moodboard-smtp-tls-'));try{await run('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',path.join(dir,'key.pem'),'-out',path.join(dir,'cert.pem'),'-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost']);}catch(e){if(e.code==='ENOENT'){await fs.rm(dir,{recursive:true,force:true});t.skip('OpenSSL is required only for the synthetic TLS fixture.');return;}throw e;}
 const cert=await fs.readFile(path.join(dir,'cert.pem')),received=[],connections=new Set();
 function smtp(socket){connections.add(socket);socket.on('error',()=>{});socket.on('close',()=>connections.delete(socket));let buffer='',data=false,lines=[],auth=false;socket.write('220 localhost synthetic SMTP\r\n');socket.on('data',chunk=>{buffer+=chunk.toString();let n;while((n=buffer.indexOf('\r\n'))>=0){const line=buffer.slice(0,n);buffer=buffer.slice(n+2);if(data){if(line==='.'){received.push(lines.join('\n'));data=false;lines=[];socket.write('250 accepted\r\n');}else lines.push(line);continue;}if(auth){auth=false;socket.write('235 authenticated\r\n');}else if(/^EHLO/.test(line))socket.write('250-localhost\r\n250 AUTH PLAIN\r\n');else if(/^AUTH PLAIN /.test(line))socket.write('235 authenticated\r\n');else if(/^AUTH PLAIN/.test(line)){auth=true;socket.write('334 \r\n');}else if(/^MAIL FROM:|^RCPT TO:/.test(line))socket.write('250 OK\r\n');else if(line==='DATA'){data=true;socket.write('354 send data\r\n');}else if(line==='QUIT'){socket.end('221 bye\r\n');}else socket.write('250 OK\r\n');}});}
 const server=tls.createServer({key:await fs.readFile(path.join(dir,'key.pem')),cert},smtp);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{for(const c of connections)c.destroy();await new Promise(r=>server.close(r));await fs.rm(dir,{recursive:true,force:true});});
 const config=mailConfig({host:'localhost',port:server.address().port,secure:true,username:'sender@example.invalid',password:'synthetic-password',from:'sender@example.invalid'});
 const untrusted=createMailer(config);await assert.rejects(untrusted.verify());untrusted.close();
 const trusted=createMailer(config,{ca:cert});assert.equal(await trusted.verify(),true);const result=await trusted.sendMail(invitationMessage({from:config.from,to:'guest@example.invalid',name:'Owner',title:'Test',link:'https://board.example.invalid/#mb-project-invite=synthetic'}));trusted.close();assert.equal(result.accepted.length,1);assert.equal(received.length,1);assert(received[0].includes('mb-project-invite='));
 const plaintext=net.createServer(smtp);await new Promise(r=>plaintext.listen(0,'127.0.0.1',r));try{const requireTLS=createMailer({...config,secure:false,port:plaintext.address().port});await assert.rejects(requireTLS.verify());requireTLS.close();}finally{for(const c of connections)c.destroy();await new Promise(r=>plaintext.close(r));}
});
