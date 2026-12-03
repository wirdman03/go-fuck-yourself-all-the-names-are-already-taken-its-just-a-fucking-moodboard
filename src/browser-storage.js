/* Browser-managed files for Safari/Firefox, which cannot grant a user-selected folder.
   These files belong to the site's local storage; exported .moodboard files remain portable. */
(function(global){
 'use strict';let database;
 async function db(){if(!database)database=new Promise((resolve,reject)=>{const request=indexedDB.open('moodboard-browser-files-v1',1);request.onupgradeneeded=()=>request.result.createObjectStore('entries',{keyPath:'path'});request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});return database;}
 async function read(path){const database=await db();return new Promise((resolve,reject)=>{const tx=database.transaction('entries','readonly'),request=tx.objectStore('entries').get(path);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
 async function write(record){const database=await db();await new Promise((resolve,reject)=>{const tx=database.transaction('entries','readwrite');tx.objectStore('entries').put(record);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Enregistrement interrompu.'));tx.onerror=()=>{};});}
 async function records(){const database=await db();return new Promise((resolve,reject)=>{const request=database.transaction('entries','readonly').objectStore('entries').getAll();request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
 function checkedName(name){if(typeof name!=='string'||!name||name==='.'||name==='..'||/[\\/\0]/.test(name))throw new TypeError('Nom de fichier incorrect.');return name;}
 class BrowserFile{
  constructor(path,name){this.kind='file';this.path=path;this.name=name;}
  async getFile(){const entry=await read(this.path);if(entry?.kind!=='file')throw new DOMException('Fichier introuvable.','NotFoundError');return new File([entry.bytes],this.name,{type:entry.mime||'',lastModified:entry.modifiedAt});}
  async createWritable(){const path=this.path;let blob=new Blob(),aborted=false;return{async write(value){if(aborted)throw Error('Écriture annulée.');blob=value instanceof Blob?value:new Blob([value]);},async close(){if(aborted)throw Error('Écriture annulée.');await write({path,name:path.split('/').at(-1),kind:'file',bytes:new Uint8Array(await blob.arrayBuffer()),mime:blob.type,modifiedAt:Date.now()});},async abort(){aborted=true;}};}
 }
 class BrowserDirectory{
  constructor(path,name){this.kind='directory';this.path=path;this.name=name;}
  async queryPermission(){return'granted';}async requestPermission(){return'granted';}
  async getDirectoryHandle(name,{create=false}={}){checkedName(name);const path=this.path+'/'+name,entry=await read(path);if(entry&&entry.kind!=='directory')throw new DOMException('Un fichier utilise déjà ce nom.','TypeMismatchError');if(!entry){if(!create)throw new DOMException('Dossier introuvable.','NotFoundError');await write({path,name,kind:'directory'});}return new BrowserDirectory(path,name);}
  async getFileHandle(name,{create=false}={}){checkedName(name);const path=this.path+'/'+name,entry=await read(path);if(entry&&entry.kind!=='file')throw new DOMException('Un dossier utilise déjà ce nom.','TypeMismatchError');if(!entry){if(!create)throw new DOMException('Fichier introuvable.','NotFoundError');await write({path,name,kind:'file',bytes:new Uint8Array(),mime:'',modifiedAt:Date.now()});}return new BrowserFile(path,name);}
  async *entries(){const prefix=this.path+'/';for(const entry of await records()){if(!entry.path.startsWith(prefix)||entry.path.slice(prefix.length).includes('/'))continue;yield[entry.name,entry.kind==='file'?new BrowserFile(entry.path,entry.name):new BrowserDirectory(entry.path,entry.name)];}}
  async removeEntry(name,{recursive=false}={}){checkedName(name);const path=this.path+'/'+name,entry=await read(path);if(!entry)throw new DOMException('Fichier introuvable.','NotFoundError');const children=(await records()).filter(e=>e.path.startsWith(path+'/'));if(children.length&&!recursive)throw new DOMException('Le dossier n’est pas vide.','InvalidModificationError');const database=await db();await new Promise((resolve,reject)=>{const tx=database.transaction('entries','readwrite');tx.objectStore('entries').delete(path);for(const child of children)tx.objectStore('entries').delete(child.path);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});}
 }
 global.MoodboardBrowserStorage={async root(){return new BrowserDirectory('workspace','Stockage de Moodboard');}};
})(globalThis);
