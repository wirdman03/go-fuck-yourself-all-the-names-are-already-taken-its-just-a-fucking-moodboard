// A consistent snapshot: metadata is atomically replaced; referenced archives are immutable.
import {promises as fs} from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const [sourceArg,destinationArg]=process.argv.slice(2);
if(!sourceArg||!destinationArg)throw Error('Usage : node server/backup.mjs DOSSIER_DONNEES NOUVEAU_DOSSIER_SAUVEGARDE');
const source=path.resolve(sourceArg),destination=path.resolve(destinationArg);
if(destination===source||destination.startsWith(source+path.sep))throw Error('Placez la sauvegarde hors du dossier actif.');
await fs.mkdir(destination,{mode:0o700});await fs.mkdir(path.join(destination,'archives'),{mode:0o700});await fs.mkdir(path.join(destination,'assets'),{mode:0o700});
const raw=await fs.readFile(path.join(source,'state.json')),state=JSON.parse(raw);
if(state.version!==1)throw Error('Format incompatible.');
let files=0;
for(const p of state.projects)for(const v of p.versions){
 if(!/^[a-f0-9-]+\.moodboard$/.test(v.file))throw Error('Chemin incorrect.');
 const bytes=await fs.readFile(path.join(source,'archives',v.file));
 if(bytes.length!==v.bytes||createHash('sha256').update(bytes).digest('hex')!==v.sha256)throw Error('Archive endommagée : sauvegarde interrompue.');
 await fs.writeFile(path.join(destination,'archives',v.file),bytes,{mode:0o600,flag:'wx'});files++;
}
let mailConfiguration=false;try{const bytes=await fs.readFile(path.join(source,'smtp.json'));await fs.writeFile(path.join(destination,'smtp.json'),bytes,{mode:0o600,flag:'wx'});mailConfiguration=true;}catch(e){if(e.code!=='ENOENT')throw e;}
const media=new Map();for(const p of state.projects)for(const [id,a]of Object.entries(p.liveAssets||{}))media.set(id,a);for(const [id,a]of media){if(!/^[a-f0-9]{64}$/.test(id))throw Error('Identifiant média incorrect.');const bytes=await fs.readFile(path.join(source,'assets',id));if(bytes.length!==a.size||createHash('sha256').update(bytes).digest('hex')!==id)throw Error('Média endommagé : sauvegarde interrompue.');await fs.writeFile(path.join(destination,'assets',id),bytes,{mode:0o600,flag:'wx'});}
// Expire sessions in the backup so a restoration cannot revive previous access tokens.
state.sessions=[];await fs.writeFile(path.join(destination,'state.json'),JSON.stringify(state),{mode:0o600,flag:'wx'});
await fs.writeFile(path.join(destination,'backup-receipt.json'),JSON.stringify({format:'moodboard-server-backup',version:1,createdAt:new Date().toISOString(),archives:files,sessionsRemoved:true,mailConfiguration,media:media.size},null,2),{mode:0o600,flag:'wx'});
console.log('Sauvegarde cohérente vérifiée : '+files+' archives.');
