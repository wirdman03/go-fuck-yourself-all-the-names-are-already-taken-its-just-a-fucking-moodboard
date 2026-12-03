'use strict';
const {app,BrowserWindow,session,dialog,Menu,ipcMain,safeStorage,shell}=require('electron');
const fs=require('node:fs/promises');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const html=path.join(__dirname,'../dist/Moodboard.html'),appURL=pathToFileURL(html).href;
const qa=process.argv.find(a=>a.startsWith('--qa-profile='));
if(qa)app.setPath('userData',path.resolve(qa.slice('--qa-profile='.length)));
function permissionTrace(permission,contents,details){if(qa){try{require('node:fs').appendFileSync(path.join(app.getPath('userData'),'permissions.log'),JSON.stringify({permission,trusted:trusted(contents),url:contents?.getURL(),origin:details?.requestingUrl||details?.requestingOrigin})+'\n');}catch{}}}
// Keep synthetic qualification keys separate from the user's real Keychain entry.
app.setName(qa?'Moodboard QA '+process.arch+' '+require('node:crypto').createHash('sha256').update(app.getPath('userData')).digest('hex').slice(0,10):'Moodboard');
if(!app.requestSingleInstanceLock())app.quit();
let window;
function trusted(contents){return contents&&!contents.isDestroyed()&&contents.getURL().split('#')[0]===appURL;}
function connectionRecord(raw){
 if(!raw||typeof raw!=='object'||'password' in raw)throw Error('Connexion incorrecte.');
 const url=new URL(raw.base);
 if(url.username||url.password||url.search||url.hash||url.pathname!=='/'||!(url.protocol==='https:'||url.protocol==='http:'&&['127.0.0.1','localhost'].includes(url.hostname)))throw Error('Adresse de connexion incorrecte.');
 if(!/^[A-Za-z0-9_-]{43}$/.test(raw.token||'')||typeof raw.user?.id!=='string'||raw.user.id.length>100)throw Error('Session incorrecte.');
 const user={};for(const key of ['id','name','username']){if(typeof raw.user[key]!=='string'||raw.user[key].length>200)throw Error('Compte incorrect.');user[key]=raw.user[key];}
 return {base:url.origin,token:raw.token,user};
}
function connectionBundle(raw){if(raw?.version!==2)return connectionRecord(raw);if(!Array.isArray(raw.connections)||raw.connections.length>32)throw Error('Liste de connexions incorrecte.');const connections=raw.connections.map(connectionRecord);if(new Set(connections.map(c=>c.base)).size!==connections.length)throw Error('Serveur dupliqué.');return{version:2,active:connections.some(c=>c.base===raw.active)?raw.active:connections[0]?.base||null,connections};}
function installConnectionStorage(){
 const file=path.join(app.getPath('userData'),'connection.encrypted');
 const guard=event=>{if(!trusted(event.sender)||event.sender!==window?.webContents||event.senderFrame!==event.sender.mainFrame)throw Error('Accès refusé.');};
 let fileQueue=Promise.resolve(),generation=0;
 const serial=task=>{const p=fileQueue.catch(()=>{}).then(task);fileQueue=p.catch(()=>{});return p;};
 async function encrypt(record,epoch){if(!await safeStorage.isAsyncEncryptionAvailable()||process.platform==='linux'&&safeStorage.getSelectedStorageBackend()==='basic_text')throw Error('Le trousseau du système est indisponible. La connexion restera limitée à cette ouverture.');const bytes=await safeStorage.encryptStringAsync(JSON.stringify(connectionBundle(record)));return serial(async()=>{if(epoch!==generation)return false;await fs.mkdir(path.dirname(file),{recursive:true,mode:0o700});await fs.writeFile(file+'.tmp',bytes,{mode:0o600});await fs.rename(file+'.tmp',file);return true;});}
 ipcMain.handle('moodboard:connection:load',async event=>{guard(event);const epoch=generation;let bytes;try{bytes=await fs.readFile(file);}catch(e){if(e.code==='ENOENT')return null;throw e;}if(!await safeStorage.isAsyncEncryptionAvailable())throw Error('Déverrouillez le trousseau pour retrouver votre connexion.');const decrypted=await safeStorage.decryptStringAsync(bytes),record=connectionBundle(JSON.parse(decrypted.result));if(epoch!==generation)return null;if(decrypted.shouldReEncrypt)await encrypt(record,epoch);return epoch===generation?record:null;});
 ipcMain.handle('moodboard:connection:save',(event,record)=>{guard(event);const checked=connectionBundle(record);return encrypt(checked,++generation);});
 ipcMain.handle('moodboard:connection:clear',event=>{guard(event);generation++;return serial(async()=>{await fs.rm(file,{force:true});return true;});});
}
function createWindow(){
 window=new BrowserWindow({width:1280,height:850,minWidth:700,minHeight:500,title:'Moodboard',backgroundColor:'#101012',show:false,webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,spellcheck:false}});
 window.webContents.setWindowOpenHandler(({url})=>{try{const publication=require('../src/publication.json'),repo=publication.repositoryUrl,allowed=[repo,repo+'/blob/main/docs/INSTALLATION-SERVEUR.md',repo+'/releases/tag/'+encodeURIComponent(publication.releaseTag)];if(/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)&&allowed.includes(url))shell.openExternal(url).catch(()=>{});}catch{}return{action:'deny'};});
 window.webContents.on('will-navigate',(event,url)=>{if(url.split('#')[0]!==appURL)event.preventDefault();});
 window.webContents.on('will-attach-webview',event=>event.preventDefault());
 window.once('ready-to-show',()=>window.show());
 window.loadFile(html);
}
app.whenReady().then(()=>{
 installConnectionStorage();
 session.defaultSession.setPermissionCheckHandler((contents,permission,origin,details)=>{permissionTrace(permission,contents,{...details,requestingOrigin:origin});const localFileGrant=!contents&&permission==='fileSystem'&&origin==='file:///'&&trusted(window?.webContents);return (trusted(contents)||localFileGrant)&&['fileSystem','fullscreen','clipboard-sanitized-write'].includes(permission);});
 session.defaultSession.setPermissionRequestHandler((contents,permission,callback,details)=>{permissionTrace(permission,contents,details);callback(trusted(contents)&&['fileSystem','fullscreen','clipboard-sanitized-write'].includes(permission));});
 session.defaultSession.on('file-system-access-restricted',async(event,details,callback)=>{
  if(!trusted(details.webContents)){callback('deny');return;}
  const {response}=await dialog.showMessageBox(window,{type:'info',title:'Choisir un dossier de projets',message:'Choisissez un dossier dédié à vos projets Moodboard.',detail:'Ce dossier système est protégé. Créez par exemple un dossier Moodboard dans Documents.',buttons:['Choisir un autre dossier','Annuler'],cancelId:1});
  callback(response===0?'tryAgain':'deny');
 });
 const template=[];if(process.platform==='darwin')template.push({label:'Moodboard',submenu:[{role:'about'},{type:'separator'},{role:'hide'},{role:'hideOthers'},{role:'unhide'},{type:'separator'},{role:'quit'}]});
 template.push({label:'Édition',submenu:[{label:'Annuler',accelerator:'CommandOrControl+Z',click:()=>window?.webContents.send('moodboard:editor-command','undo')},{label:'Rétablir',accelerator:process.platform==='darwin'?'Shift+Command+Z':'Control+Y',click:()=>window?.webContents.send('moodboard:editor-command','redo')},{type:'separator'},{role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'}]},{label:'Affichage',submenu:[{role:'reload'},{role:'resetZoom'},{role:'zoomIn'},{role:'zoomOut'},{role:'togglefullscreen'}]},{label:'Fenêtre',submenu:[{role:'minimize'},{role:'close'}]});
 Menu.setApplicationMenu(Menu.buildFromTemplate(template));
 createWindow();app.on('activate',()=>{if(!BrowserWindow.getAllWindows().length)createWindow();});
});
app.on('second-instance',()=>{if(window){if(window.isMinimized())window.restore();window.show();window.focus();}});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
