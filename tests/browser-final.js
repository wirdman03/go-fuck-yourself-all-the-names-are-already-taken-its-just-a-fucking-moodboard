async page=>{
 await page.getByRole('button',{name:/Ouvrir « moodboard-e2e-secondary »/}).click();await page.getByRole('dialog',{name:'Où enregistrer vos projets ?'}).waitFor({state:'hidden'});await page.getByRole('button',{name:'Ouvrir le projet Mon projet local',exact:true}).click();
 if(await page.getByRole('textbox',{name:'Texte de la carte',exact:true}).inputValue()!=='Modification entièrement hors ligne')throw Error('Latest disk version not reopened');
 // Recovery UI must produce a selectable restore action, not just list metadata.
 await page.locator('#ml-editor-files').click();await page.locator('#ml-recover').click();await page.getByRole('dialog',{name:/Copies de secours ·/}).waitFor();if(!await page.getByRole('button',{name:'Restaurer',exact:true}).count())throw Error('No restore action');await page.getByRole('button',{name:'Fermer',exact:true}).click();
 // Retained editor interactions still work with disk persistence active.
 await page.getByRole('button',{name:'Choisir l’icône du projet',exact:true}).click();await page.locator('#mc-icon-dialog').getByRole('button',{name:'Festival',exact:true}).click();if(!await page.locator('#mc-project-icon svg.lucide-tent').count())throw Error('Icon editor regression');
 const card=page.getByRole('article',{name:'Une idée · text',exact:true}),header=card.locator('.mc-node-header'),title=card.locator('.mc-node-title'),h=await header.boundingBox(),t=await title.boundingBox();if(t.width>=h.width*.8)throw Error('Title click area expanded again');
 await page.getByRole('button',{name:'Liste ou checklist',exact:true}).click();await page.locator('#mc-create-list').click();await page.waitForFunction(()=>document.querySelector('#ml-editor-state').textContent==='Enregistré dans le dossier de projets');
 await page.getByRole('button',{name:'Tous les projets',exact:true}).click();for(const width of[1180,736,390,320]){await page.setViewportSize({width,height:850});const overflow=await page.locator('#bm-canvas').evaluate(el=>el.scrollWidth-el.clientWidth);if(overflow>1)throw Error('Overflow '+width);}
 await page.setViewportSize({width:1180,height:850});return{checks:'final rebuild reads disk; recovery actions, icons, list tool and precise title hitbox intact; widths 320–1180'};
}
