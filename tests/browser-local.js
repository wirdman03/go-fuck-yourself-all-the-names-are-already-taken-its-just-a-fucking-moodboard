async page=>{
 await page.reload();if(await page.locator('#ml-welcome').evaluate(el=>el.open))await page.getByRole('button',{name:'J’ai compris, continuer',exact:true}).click();
 await page.setViewportSize({width:1180,height:850});
 await page.evaluate(()=>{window.showDirectoryPicker=async()=>{const root=await navigator.storage.getDirectory();return root.getDirectoryHandle('moodboard-e2e-primary3',{create:true});};});
 await page.getByRole('button',{name:'Choisir un dossier de projets',exact:true}).click();
 await page.getByRole('dialog',{name:'Où enregistrer vos projets ?',exact:true}).waitFor({state:'hidden'});
 if(await page.locator('.mc-project-tile').count())throw Error('Fresh folder has invented projects');
 await page.getByRole('button',{name:'Nouveau projet',exact:true}).click();await page.locator('#mc-project-name').fill('Mon projet local');await page.getByRole('button',{name:'Créer le projet',exact:true}).click();
 await page.getByRole('button',{name:'Ajouter une carte texte',exact:true}).click();await page.getByRole('textbox',{name:'Texte de la carte',exact:true}).fill('Note durable écrite sans quitter le champ');
 const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a7XcAAAAASUVORK5CYII=','base64'),document=Buffer.from('%PDF-1.4\nDocument de qualification uniquement\n%%EOF');
 await page.locator('#mc-upload').setInputFiles({name:'image-test.png',mimeType:'image/png',buffer:image});await page.locator('.mc-node[data-id] img.mc-photo').waitFor();
 await page.locator('#mc-upload-document').setInputFiles({name:'document-test.pdf',mimeType:'application/pdf',buffer:document});await page.getByRole('link',{name:'Télécharger le document',exact:true}).waitFor();
 await page.waitForFunction(()=>document.querySelector('#ml-editor-state').textContent==='Enregistré dans le dossier de projets',{timeout:20000});
 const disk=await page.evaluate(async()=>{const root=await(await navigator.storage.getDirectory()).getDirectoryHandle('moodboard-e2e-primary3');const dirs=[];for await(const [name,h]of root.entries())if(h.kind==='directory')dirs.push([name,h]);if(dirs.length!==1)throw Error('Expected one project folder');const [folder,dir]=dirs[0];const main=await(await dir.getFileHandle('projet.moodboard')).getFile(),backup=await(await dir.getFileHandle('projet.secours.moodboard')).getFile(),archive=await MoodboardLocal.readArchive(main);return{folder,mainBytes:main.size,backupBytes:backup.size,data:archive.data,assets:[...archive.assets.values()].map(a=>({name:a.name,size:a.blob.size,id:a.id}))};});
 if(!disk.data.nodes[disk.data.active].some(n=>n.text==='Note durable écrite sans quitter le champ')||disk.assets.length!==2||disk.mainBytes<=image.length+document.length||!disk.backupBytes)throw Error('Archive incomplete '+JSON.stringify(disk));
 // Persisted Blobs and handles survive a real page reload.
 await page.reload();await page.getByRole('button',{name:/Ouvrir « moodboard-e2e-primary3 »/}).click();await page.getByRole('dialog',{name:'Où enregistrer vos projets ?'}).waitFor({state:'hidden'});await page.getByRole('button',{name:'Ouvrir le projet Mon projet local',exact:true}).click();
 if(await page.getByRole('textbox',{name:'Texte de la carte',exact:true}).inputValue()!=='Note durable écrite sans quitter le champ')throw Error('Text lost on restart');
 const media=await page.locator('.mc-photo').evaluate(async el=>{return{complete:el.complete,width:el.naturalWidth,blob:el.src.startsWith('blob:')};});
 if(!media.blob||!media.complete||media.width!==1)throw Error('Image lost');
 if(await page.getByRole('link',{name:'Télécharger le document',exact:true}).getAttribute('download')!=='document-test.pdf')throw Error('Document filename lost');
 // A second edit must rotate a valid, previous file into the separate backup.
 await page.getByRole('textbox',{name:'Texte de la carte',exact:true}).fill('Deuxième version durable');await page.waitForFunction(()=>document.querySelector('#ml-editor-state').textContent==='Enregistré dans le dossier de projets',{timeout:20000});
 const versions=await page.evaluate(async()=>{const root=await(await navigator.storage.getDirectory()).getDirectoryHandle('moodboard-e2e-primary3');let dir;for await(const [,h]of root.entries())if(h.kind==='directory')dir=h;const main=await MoodboardLocal.readArchive(await(await dir.getFileHandle('projet.moodboard')).getFile()),old=await MoodboardLocal.readArchive(await(await dir.getFileHandle('projet.secours.moodboard')).getFile());const text=x=>Object.values(x.data.nodes).flat().find(n=>n.type==='text').text;return{current:text(main),backup:text(old),assets:old.assets.size};});
 if(versions.current!=='Deuxième version durable'||versions.backup!=='Note durable écrite sans quitter le champ'||versions.assets!==2)throw Error('Backup rotation failure '+JSON.stringify(versions));
 return{disk,versions,checks:'folder-first, project auto-save, exact media, real reload, previous disk backup'};
}
