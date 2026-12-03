/* Moodboard local — project format and transactional persistence. No network access. */
(function (global) {
 'use strict';
 const FORMAT='moodboard-local', VERSION=1, MAX_ARCHIVE=512*1024*1024, MAX_FILE=128*1024*1024;
 const utf8=new TextEncoder(),decode=new TextDecoder('utf-8',{fatal:true}), clone=v=>structuredClone(v);
 const forbidden=new Set(['__proto__','prototype','constructor']);
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 function check(ok,message){if(!ok)throw new Error(message);}
 function validId(id){return typeof id==='string'&&id.length>0&&id.length<=160&&!forbidden.has(id)&&/^[a-zA-Z0-9][a-zA-Z0-9._:-]*$/.test(id);}
 function validate(data){
  check(data&&typeof data==='object'&&Array.isArray(data.projects)&&Array.isArray(data.boards),'Projet illisible : structure absente.');
  check(data.projects.length<=1000&&data.boards.length<=2000,'Ce projet dépasse les limites de sécurité de cette version.');
  check(data.nodes&&data.links&&typeof data.nodes==='object'&&typeof data.links==='object','Contenu du projet absent.');
  const projects=new Map(),boards=new Map(),ids=new Set();
  for(const p of data.projects){check(validId(p.id)&&!projects.has(p.id)&&typeof p.title==='string'&&p.title.length<=1000,'Identité du projet incorrecte.');projects.set(p.id,p);}
  for(const b of data.boards){check(validId(b.id)&&!boards.has(b.id)&&typeof b.title==='string'&&b.title.length<=1000&&projects.has(b.project),'Identité du canevas incorrecte.');boards.set(b.id,b);}
  for(const collection of [data.nodes,data.links])check(!Array.isArray(collection)&&Object.keys(collection).length===boards.size&&Object.keys(collection).every(id=>boards.has(id)&&!forbidden.has(id)),'Contenu de canevas non référencé ou incorrect.');
  let count=0;
  for(const b of data.boards){
   const rows=data.nodes[b.id],links=data.links[b.id];check(Array.isArray(rows)&&Array.isArray(links),'Canevas incomplet.');count+=rows.length;check(count<=50000&&links.length<=100000,'Trop de cartes ou de liens.');
   const byId=new Map();
   for(const n of rows){
    check(validId(n.id)&&!ids.has(n.id)&&['text','image','video','pile','board','link','color','checklist','list','document'].includes(n.type),'Carte inconnue ou dupliquée.');ids.add(n.id);byId.set(n.id,n);
    check([n.x,n.y,n.w].every(x=>Number.isFinite(x)&&Math.abs(x)<1e8)&&n.w>0&&(!own(n,'h')||Number.isFinite(n.h)&&n.h>0&&n.h<1e8),'Dimensions de carte incorrectes.');
    if(n.assetId)check(/^[a-f0-9]{64}$/.test(n.assetId),'Identifiant de média incorrect.');
    if(n.type==='video')check(typeof n.assetId==='string'&&/^[a-f0-9]{64}$/.test(n.assetId),'Fichier vidéo absent.');
    if(n.type==='board')check(boards.has(n.target)&&boards.get(n.target).parent===b.id&&boards.get(n.target).project===b.project,'Lien de canevas incohérent.');
    if(n.type==='list'||n.type==='checklist')check(Array.isArray(n.items)&&n.items.length<=10000&&n.items.every(x=>typeof x.text==='string'),'Liste illisible.');
    check(!own(n,'image')&&!own(n,'fileURL'),'Adresse temporaire dans le projet enregistré.');
   }
   for(const n of rows){const seen=new Set([n.id]);let id=n.parent;while(id){const p=byId.get(id);check(p?.type==='pile'&&!seen.has(id),'Imbrication de piles incorrecte.');seen.add(id);id=p.parent;}}
   for(const link of links)check(Array.isArray(link)&&link.length===2&&byId.has(link[0])&&byId.has(link[1]),'Lien entre cartes incorrect.');
   const seen=new Set([b.id]);let id=b.parent;while(id){const p=boards.get(id);check(p&&!seen.has(id)&&p.project===b.project,'Imbrication de canevas incorrecte.');seen.add(id);id=p.parent;}
  }
  check(data.active==null||boards.has(data.active),'Canevas actif introuvable.');check(data.project==null||projects.has(data.project),'Projet actif introuvable.');
  return data;
 }
 function clean(data){const out=clone(data);for(const p of out.projects)p.mode='local';for(const rows of Object.values(out.nodes))for(const n of rows){delete n.image;delete n.fileURL;}validate(out);return out;}
 function projectOnly(workspace,id){const d=clean(workspace),p=d.projects.find(p=>p.id===id);check(p,'Choisissez un projet.');d.projects=[p];d.boards=d.boards.filter(b=>b.project===id);const keep=new Set(d.boards.map(b=>b.id));for(const owner of Object.keys(d.nodes))if(!keep.has(owner)){delete d.nodes[owner];delete d.links[owner];}d.project=id;d.active=keep.has(d.active)?d.active:keep.has(p.lastBoard)?p.lastBoard:d.boards[0]?.id||null;return d;}
 function assetIds(data){return new Set(Object.values(data.nodes).flat().map(n=>n.assetId).filter(Boolean));}
 async function sha256(bytes){const b=bytes instanceof Blob?await bytes.arrayBuffer():bytes;return Array.from(new Uint8Array(await global.crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');}
 const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
 function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return(c^0xffffffff)>>>0;}
 function header(size){const b=new Uint8Array(size);return[b,new DataView(b.buffer)];}
 // ZIP STORE avoids a dependency and keeps imported media bytes unchanged.
 async function zip(entries){check(entries.length<=10000,'Trop de médias dans un seul projet.');let offset=0;const pieces=[],central=[];for(const [name,source]of entries){const bytes=source instanceof Blob?new Uint8Array(await source.arrayBuffer()):source;check(bytes.byteLength<=MAX_FILE,'Fichier trop volumineux (128 Mo maximum).');const path=utf8.encode(name),crc=crc32(bytes);let[b,h]=header(30);h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint32(14,crc,true);h.setUint32(18,bytes.length,true);h.setUint32(22,bytes.length,true);h.setUint16(26,path.length,true);pieces.push(b,path,bytes);let[c,ch]=header(46);ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x800,true);ch.setUint32(16,crc,true);ch.setUint32(20,bytes.length,true);ch.setUint32(24,bytes.length,true);ch.setUint16(28,path.length,true);ch.setUint32(42,offset,true);central.push(c,path);offset+=30+path.length+bytes.length;check(offset<=MAX_ARCHIVE,'Projet trop volumineux pour cette version (512 Mo maximum).');}const centralLength=central.reduce((n,b)=>n+b.length,0);check(offset+centralLength+22<=MAX_ARCHIVE,'Projet trop volumineux (512 Mo maximum).');let[end,e]=header(22);e.setUint32(0,0x06054b50,true);e.setUint16(8,entries.length,true);e.setUint16(10,entries.length,true);e.setUint32(12,centralLength,true);e.setUint32(16,offset,true);return new Blob([...pieces,...central,end],{type:'application/x-moodboard+zip'});}
 async function unzip(blob){
  check(blob.size<=MAX_ARCHIVE&&blob.size>=22,'Fichier projet vide ou trop volumineux.');const bytes=new Uint8Array(await blob.arrayBuffer()),v=new DataView(bytes.buffer);let end=-1;for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--)if(v.getUint32(p,true)===0x06054b50){end=p;break;}check(end>=0,'Ce fichier n’est pas un projet Moodboard.');
  check(v.getUint16(end+4,true)===0&&v.getUint16(end+6,true)===0,'Archive fractionnée non prise en charge.');const count=v.getUint16(end+10,true),centralSize=v.getUint32(end+12,true),start=v.getUint32(end+16,true);check(count<=10000&&v.getUint16(end+8,true)===count&&start+centralSize===end&&end+22+v.getUint16(end+20,true)===bytes.length,'Index du fichier endommagé.');
  const files=new Map(),ranges=[];let p=start;
  for(let i=0;i<count;i++){
   check(p+46<=end&&v.getUint32(p,true)===0x02014b50,'Index du projet incorrect.');const flags=v.getUint16(p+8,true),method=v.getUint16(p+10,true),crc=v.getUint32(p+16,true),size=v.getUint32(p+24,true),packed=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),extra=v.getUint16(p+30,true),comment=v.getUint16(p+32,true),offset=v.getUint32(p+42,true);check(p+46+nl+extra+comment<=end&&method===0&&!(flags&9)&&size===packed&&size<=MAX_FILE,'Entrée compressée, chiffrée ou incorrecte.');const name=decode.decode(bytes.subarray(p+46,p+46+nl));check(/^(project\.json|backup\.json|assets\/[a-f0-9]{64})$/.test(name)&&!files.has(name),'Nom de fichier non autorisé ou dupliqué.');check(offset+30<=start&&v.getUint32(offset,true)===0x04034b50,'Entrée du fichier manquante.');const localNL=v.getUint16(offset+26,true),localExtra=v.getUint16(offset+28,true),from=offset+30+localNL+localExtra;check(from+size<=start&&v.getUint16(offset+8,true)===0&&v.getUint32(offset+18,true)===size&&v.getUint32(offset+22,true)===size&&v.getUint32(offset+14,true)===crc&&decode.decode(bytes.subarray(offset+30,offset+30+localNL))===name,'Média endommagé.');check(ranges.every(([a,b])=>from+size<=a||offset>=b),'Entrées superposées.');ranges.push([offset,from+size]);const content=bytes.subarray(from,from+size);check(crc32(content)===crc,'Le contrôle d’intégrité du fichier a échoué.');files.set(name,content);p+=46+nl+extra+comment;
  }check(p===end,'Index incomplet.');return files;
 }
 async function makeArchive(data,previous,getAsset){
  const current=clean(data),backup=previous?clean(previous):null;check(current.projects.length===1,'Un fichier contient un seul projet.');const needed=new Set([...assetIds(current),...(backup?assetIds(backup):[])]),assets=[],entries=[];
  for(const id of needed){const a=await getAsset(id);check(a?.blob instanceof Blob,'Un média manque : enregistrement interrompu.');check(await sha256(a.blob)===id,'Un média est endommagé : enregistrement interrompu.');assets.push({id,name:a.name||'fichier',mime:a.mime||a.blob.type||'application/octet-stream',size:a.blob.size});entries.push(['assets/'+id,a.blob]);}
  const document={format:FORMAT,version:VERSION,savedAt:new Date().toISOString(),data:current,assets};entries.unshift(['project.json',utf8.encode(JSON.stringify(document))]);if(backup)entries.push(['backup.json',utf8.encode(JSON.stringify({format:FORMAT,version:VERSION,data:backup}))]);return zip(entries);
 }
 async function readArchive(file){
  const entries=await unzip(file);check(entries.has('project.json'),'Projet absent du fichier.');check(entries.get('project.json').length<20*1024*1024,'Description du projet trop volumineuse.');const doc=JSON.parse(decode.decode(entries.get('project.json')));check(doc.format===FORMAT&&doc.version===VERSION,'Version du format non prise en charge.');validate(doc.data);check(doc.data.projects.length===1&&Array.isArray(doc.assets),'Projet incomplet.');const assets=new Map();
  for(const a of doc.assets){check(a&&/^[a-f0-9]{64}$/.test(a.id)&&!assets.has(a.id)&&typeof a.name==='string'&&typeof a.mime==='string'&&a.name.length<=1000&&a.mime.length<200,'Description de média incorrecte.');const bytes=entries.get('assets/'+a.id);check(bytes&&a.size===bytes.length&&await sha256(bytes)===a.id,'Média manquant ou contrôle SHA-256 incorrect.');assets.set(a.id,{id:a.id,name:a.name,mime:a.mime,blob:new Blob([bytes],{type:a.mime})});}
  let backup=null;if(entries.has('backup.json')){const b=JSON.parse(decode.decode(entries.get('backup.json')));check(b.format===FORMAT&&b.version===VERSION,'Copie de secours incorrecte.');validate(b.data);check(b.data.projects.length===1&&b.data.projects[0].id===doc.data.projects[0].id,'Copie de secours d’un autre projet.');backup=b.data;}
  const expected=new Set([...assetIds(doc.data),...(backup?assetIds(backup):[])]);check([...expected].every(id=>assets.has(id))&&assets.size===expected.size&&entries.size===assets.size+1+(backup?1:0),'Médias du projet incomplets.');return{data:doc.data,backup,assets,savedAt:doc.savedAt};
 }
 function req(request){return new Promise((resolve,reject)=>{request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
 function done(tx){const promise=new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||new Error('Enregistrement annulé.'));tx.onerror=()=>{};});promise.catch(()=>{});return promise;}
 class LocalStore{
  constructor(name='moodboard-local-v1'){this.name=name;this.db=null;this.revision=0;}
  async open(){this.db=await new Promise((resolve,reject)=>{const r=indexedDB.open(this.name,1);r.onupgradeneeded=()=>{for(const name of['workspace','assets','backups','settings'])r.result.createObjectStore(name,{keyPath:'id'});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(new Error('Fermez l’autre fenêtre Moodboard pour ouvrir le stockage.'));});this.db.onversionchange=()=>this.db.close();return this;}
  tx(names,mode='readonly'){if(!this.db)throw new Error('Le stockage n’est pas encore ouvert. Réessayez l’ouverture de Moodboard.');try{return this.db.transaction(names,mode,{durability:'strict'});}catch(e){if(e instanceof TypeError)return this.db.transaction(names,mode);throw e;}}
  async get(store,id){const tx=this.tx([store]);const value=await req(tx.objectStore(store).get(id));if(store==='assets'&&value&&!value.blob&&value.bytes)value.blob=new Blob([value.bytes],{type:value.mime||'application/octet-stream'});return value;}
  async load(){const r=await this.get('workspace','main');this.revision=r?.revision||0;if(r){validate(r.data);return r;}return null;}
  async putAsset(file){check(file.size<=MAX_FILE,'Choisissez un fichier de moins de 128 Mo.');const id=await sha256(file),existing=await this.get('assets',id);if(!existing){const bytes=new Uint8Array(await file.arrayBuffer()),tx=this.tx(['assets'],'readwrite'),finished=done(tx);tx.objectStore('assets').put({id,name:file.name||'fichier',mime:file.type||'application/octet-stream',bytes});await finished;}return{id,name:file.name||existing?.name||'fichier',mime:file.type||existing?.mime||'application/octet-stream',size:file.size};}
  async commit(data,ui={},options={}){
   const encodedAssets=options.assets?await Promise.all([...options.assets.values()].map(async asset=>{const{blob,...metadata}=asset;return{...metadata,bytes:asset.bytes||new Uint8Array(await blob.arrayBuffer())};})):null;const copy=clean(data),now=Date.now(),tx=this.tx(['workspace','assets','backups','settings'],'readwrite'),finished=done(tx),ws=tx.objectStore('workspace'),old=await req(ws.get('main'));
   if((old?.revision||0)!==this.revision){tx.abort();await finished.catch(()=>{});throw new Error('Une autre fenêtre a modifié cet espace. Rechargez avant de continuer.');}
   if(encodedAssets)for(const asset of encodedAssets)tx.objectStore('assets').put(asset);
   for(const id of assetIds(copy)){if(!await req(tx.objectStore('assets').get(id))){tx.abort();await finished.catch(()=>{});throw new Error('Un média manque ; aucune donnée existante n’a été remplacée.');}}
   if(old){const snapshots=tx.objectStore('backups');snapshots.put({...old,id:'last'});const marker=await req(tx.objectStore('settings').get('last-history'));if(options.checkpoint||!marker||now-marker.at>=60000){snapshots.put({...old,id:'history-'+now+'-'+old.revision});tx.objectStore('settings').put({id:'last-history',at:now});const keys=await req(snapshots.getAllKeys());const histories=keys.filter(k=>k.startsWith('history-')).sort();for(const key of histories.slice(0,-12))snapshots.delete(key);}}
   const next={id:'main',data:copy,ui:clone(ui),revision:this.revision+1,savedAt:now};ws.put(next);await finished;this.revision=next.revision;return next;
  }
  async versions(){const tx=this.tx(['backups']);return(await req(tx.objectStore('backups').getAll())).sort((a,b)=>b.savedAt-a.savedAt);}
  async setting(id,value){if(arguments.length===1)return(await this.get('settings',id))?.value;const tx=this.tx(['settings'],'readwrite'),finished=done(tx);tx.objectStore('settings').put({id,value});await finished;}
 }
 const api={FORMAT,VERSION,MAX_ARCHIVE,MAX_FILE,validate,clean,projectOnly,assetIds,sha256,crc32,zip,unzip,makeArchive,readArchive,LocalStore};global.MoodboardLocal=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
