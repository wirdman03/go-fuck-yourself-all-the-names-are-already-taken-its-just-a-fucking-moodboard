import {createSharingServer} from './server.mjs';
const port=Number(process.env.PORT||18930),origin=process.env.PUBLIC_ORIGIN||`http://127.0.0.1:${port}`;
const app=await createSharingServer({telemetryFile:process.env.TELEMETRY_FILE||null,trustedProxyIP:process.env.TRUSTED_PROXY_IP||null,clientOrigins:(process.env.ALLOWED_CLIENT_ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean),directory:process.env.DATA_DIR||'moodboard-data',origin,maxArchive:Number(process.env.MAX_ARCHIVE_MIB||64)*1024*1024,quota:Number(process.env.QUOTA_MIB||2048)*1024*1024});
app.server.listen(port,process.env.LISTEN_HOST||'127.0.0.1',()=>{
 console.log(`Moodboard : ${origin}`);
 if(app.setupToken)console.log('Premier démarrage : le code d’initialisation se trouve dans DATA_DIR/setup-token. Ouvrez Paramètres → Serveur et amis → Initialiser mon serveur.');
});
let closing=false;for(const signal of ['SIGTERM','SIGINT'])process.on(signal,async()=>{if(closing)return;closing=true;await app.close();process.exit(0);});
