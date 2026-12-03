// Isolated browser fixture. Never use for a real deployment.
import {promises as fs} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createSharingServer} from '../server/server.mjs';
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'moodboard-browser-sharing-'));
await fs.writeFile(path.join(dir,'setup-token'),'synthetic-browser-bootstrap-token-not-production',{mode:0o600});
const port=Number(process.env.MOODBOARD_QA_PORT||18941);
const app=await createSharingServer({directory:dir,clientOrigins:(process.env.MOODBOARD_QA_CLIENT_ORIGINS||'').split(',').filter(Boolean),origin:'http://127.0.0.1:'+port});
app.server.listen(port,'127.0.0.1',()=>console.log('Synthetic sharing fixture ready on loopback'+port+'.'));
let closed=false;for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{if(closed)return;closed=true;await app.close();await fs.rm(dir,{recursive:true,force:true});process.exit(0);});
