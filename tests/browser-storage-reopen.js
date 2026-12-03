async page=>{
 await page.locator('#mc-home').waitFor({state:'visible'});
 if(await page.locator('#ml-welcome').isVisible()||await page.locator('#ml-location').isVisible())throw Error('Storage setup requested again');
 await page.getByRole('button',{name:'Ouvrir le projet Safari local project',exact:true}).click();
 await page.locator('.mc-note-text').waitFor();
 if(await page.locator('.mc-note-text').inputValue()!=='Saved in Safari private file storage')throw Error('Saved text missing after restart');
 if(!await page.locator('#mc-nodes img.mc-photo').isVisible())throw Error('Saved image missing after restart');
 await page.locator('#ml-editor-save').click();await page.waitForFunction(()=>!document.querySelector('#ml-editor-save').disabled);
 await page.locator('#mc-back-projects').click();
 await page.waitForFunction(()=>document.querySelector('#ml-home-state').textContent.includes('Enregistré sur cet appareil'));
 // Onboarding metadata can be missing independently of the saved workspace.
 await page.evaluate(async()=>{const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('moodboard-local-preferences-v1');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});await new Promise((resolve,reject)=>{const tx=db.transaction('settings','readwrite');for(const key of ['last-directory','welcome-v1'])tx.objectStore('settings').delete(key);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});db.close();});
 await page.reload();await page.locator('#mc-home').waitFor({state:'visible'});
 if(await page.locator('#ml-location').isVisible()||await page.locator('#ml-welcome').isVisible())throw Error('Existing browser workspace not recovered automatically');
 if(await page.getByRole('button',{name:'Ouvrir le projet Safari local project',exact:true}).count()!==1)throw Error('Project missing or duplicated');
 return {checks:['Full browser restart preserves text and image','No storage chooser on reopening','Existing workspace recovered without onboarding metadata','No project duplication']};
}
