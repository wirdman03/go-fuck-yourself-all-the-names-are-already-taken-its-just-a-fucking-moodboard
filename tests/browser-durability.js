async page=>{
 // Exercise the transaction implementation against real IndexedDB, including rollback.
 const transactions=await page.evaluate(async()=>{
  const L=MoodboardLocal,name='moodboard-e2e-tx-'+Date.now(),a=await new L.LocalStore(name).open(),b=await new L.LocalStore(name).open();await a.load();await b.load();
  const d={projects:[{id:'p',title:'Test',mode:'local'}],project:'p',active:'c',boards:[{id:'c',title:'Plan',parent:null,project:'p'}],nodes:{c:[{id:'n',type:'text',title:'Note',text:'Intact',x:0,y:0,w:200}]},links:{c:[]}};
  await a.commit(d);let rejected=false;try{await b.commit(d);}catch{rejected=true;}if(!rejected)throw Error('Concurrent stale commit accepted');
  const blob=new Blob(['média transactionnel']),id=await L.sha256(blob),bad=structuredClone(d);bad.nodes.c.push({id:'i',type:'image',title:'Image',x:0,y:0,w:100,assetId:'b'.repeat(64)});
  let rolled=false;try{await a.commit(bad,{}, {assets:new Map([[id,{id,name:'transaction.txt',mime:'text/plain',blob}]])});}catch{rolled=true;}if(!rolled||await a.get('assets',id))throw Error('Media transaction was not rolled back');if((await a.load()).data.nodes.c.length!==1)throw Error('Invalid commit changed existing workspace');a.db.close();b.db.close();indexedDB.deleteDatabase(name);return'CAS and atomic media rollback';
 });
 // Actual large binary survives the automatic disk write and page reopening.
 const bytes=Buffer.alloc(4*1024*1024);for(let i=0;i<bytes.length;i++)bytes[i]=i%251;await page.locator('#mc-upload-document').setInputFiles({name:'document-4Mo.bin',mimeType:'application/octet-stream',buffer:bytes});await page.getByRole('link',{name:'Télécharger le document',exact:true}).count();await page.waitForFunction(()=>document.querySelector('#ml-editor-state').textContent==='Enregistré dans le dossier de projets');
 const proof=await page.evaluate(async()=>{const root=await(await navigator.storage.getDirectory()).getDirectoryHandle('moodboard-e2e-secondary');for await(const [,dir]of root.entries())if(dir.kind==='directory'){const project=await MoodboardLocal.readArchive(await(await dir.getFileHandle('projet.moodboard')).getFile());const node=Object.values(project.data.nodes).flat().find(n=>n.fileName==='document-4Mo.bin'),asset=project.assets.get(node.assetId),b=new Uint8Array(await asset.blob.arrayBuffer());if(b.length!==4*1024*1024||!b.every((v,i)=>v===i%251))throw Error('Binary not exact');return{bytes:b.length,hash:node.assetId,assetCount:project.assets.size};}});
 await page.reload();await page.getByRole('button',{name:/Ouvrir « moodboard-e2e-secondary »/}).click();await page.getByRole('dialog',{name:'Où enregistrer vos projets ?'}).waitFor({state:'hidden'});await page.getByRole('button',{name:'Ouvrir le projet Mon projet local',exact:true}).click();if(!await page.locator('a[download="document-4Mo.bin"]').count())throw Error('Large file lost after reopening');
 // No network dependency during normal editing after the HTML is loaded.
 await page.context().setOffline(true);await page.getByRole('textbox',{name:'Texte de la carte',exact:true}).fill('Modification entièrement hors ligne');await page.waitForFunction(()=>document.querySelector('#ml-editor-state').textContent==='Enregistré dans le dossier de projets');await page.context().setOffline(false);
 return{transactions,proof,offline:'edit and file/backup write without network'};
}
