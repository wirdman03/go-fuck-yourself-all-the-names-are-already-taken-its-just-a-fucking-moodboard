 // Project selection is separate from selecting cards inside a canvas.
 let projectSelectionMode=false,projectDeleting=false;const selectedProjects=new Set(),projectEntries=new Map();
 function projectHomeTab(tab){homeTab=tab;$('ml-project-source').value=tab==='projects'?'local':tab==='online'?'online':'all';$('mc-project-search').value='';projectSelectionMode=false;selectedProjects.clear();showHome();}
 function projectToggleSelection(key){if(projectDeleting)return;if(selectedProjects.has(key))selectedProjects.delete(key);else selectedProjects.add(key);projectSelectionPaint();}
 function projectSelectable(tile,key,title,remote=null){projectEntries.set(key,{key,title,...(remote||{})});tile.dataset.projectKey=key;const check=document.createElement('button');check.type='button';check.className='ml-project-check';check.setAttribute('role','checkbox');check.setAttribute('aria-label','Sélectionner '+title);check.onclick=()=>projectToggleSelection(key);tile.append(check);}
 function projectSelectionPaint(){const visible=new Set([...$('mc-project-grid').children].map(t=>t.dataset.projectKey));for(const key of selectedProjects)if(!visible.has(key))selectedProjects.delete(key);$('mc-project-grid').classList.toggle('ml-selecting',projectSelectionMode);for(const tile of $('mc-project-grid').children){const selected=selectedProjects.has(tile.dataset.projectKey);tile.classList.toggle('ml-selected',selected);const check=tile.querySelector('.ml-project-check');if(check){check.hidden=!projectSelectionMode;check.textContent=selected?'✓':'';check.setAttribute('aria-checked',String(selected));}}
  $('ml-project-select').hidden=projectSelectionMode;$('ml-project-select').setAttribute('aria-pressed',String(projectSelectionMode));for(const id of ['ml-project-select-all','ml-project-delete','ml-project-cancel-selection'])$(id).hidden=!projectSelectionMode;$('ml-project-selected-count').textContent=projectSelectionMode?selectedProjects.size+' sélectionné(s)':'';$('ml-project-delete').disabled=!selectedProjects.size||projectDeleting;
 }
 $('ml-project-select').onclick=()=>{projectSelectionMode=true;projectSelectionPaint();};$('ml-project-cancel-selection').onclick=()=>{projectSelectionMode=false;selectedProjects.clear();projectSelectionPaint();};$('ml-project-select-all').onclick=()=>{for(const tile of $('mc-project-grid').children)selectedProjects.add(tile.dataset.projectKey);projectSelectionPaint();};
 async function projectRemoveLocal(id){const p=data.projects.find(p=>p.id===id);if(!p)return;clearTimeout(diskTimers.get(id));diskTimers.delete(id);if(diskQueues.has(id))await diskQueues.get(id);await flushLocal();const archive=await archiveFor(id),trash=await rootDirectory.getDirectoryHandle('.moodboard-corbeille',{create:true}),name='projet-'+Date.now()+'-'+crypto.randomUUID()+'.moodboard';await Disk.writeVerified(trash,name,archive);
  const binding=bindings.get(id);if(binding)await Disk.writeVerified(binding.directory,'.moodboard-supprime.json',new Blob([JSON.stringify({format:'moodboard-deleted',project:id,trash:name})],{type:'application/json'}));
  const next=Local.clean(data),ids=new Set(next.boards.filter(b=>b.project===id).map(b=>b.id));next.projects=next.projects.filter(p=>p.id!==id);next.boards=next.boards.filter(b=>!ids.has(b.id));for(const owner of ids){delete next.nodes[owner];delete next.links[owner];}if(next.project===id){next.project=next.projects[0]?.id||null;next.active=next.boards.find(b=>b.project===next.project)?.id||null;}let record;try{record=await store.commit(next,{screen:'home',closedBranches:[...closedBranches]},{checkpoint:true});}catch(error){if(binding)await binding.directory.removeEntry('.moodboard-supprime.json').catch(()=>{});throw error;}data=await hydrate(next);localRecord=record;generation++;savedGeneration=generation;delete sharingLinks[id];await sharingSaveLinks();bindings.delete(id);diskErrors.delete(id);liveClients.delete(id);await store.setting('project-trash-v1',[...(await store.setting('project-trash-v1')||[]),{name,title:p.title,deletedAt:Date.now()}]);if(binding){await binding.directory.removeEntry(binding.main).catch(()=>{});await binding.directory.removeEntry(binding.backup).catch(()=>{});}clearTimeout(diskTimers.get(id));diskTimers.delete(id);normalize();screen='home';
 }
 // A stale sharing association must never prevent deleting a received local copy.
 function projectDeletionPlan(entry,localOnly=false){
  const link=sharingLinks[entry.key],remote=entry.remote||sharingRemote(link),base=entry.base||link?.server;
  const connection=entry.remote?serverConnections.get(base):sharingConnection(link);
  const local=!!data.projects.find(p=>p.id===entry.key);
  const detached=local&&(localOnly||!link||link.blocked||link.trashedAt||sharingIsSuspended(link)||!connection?.session?.token);
  return{entry,local,base,remote,remoteId:entry.remote?.id||link?.remoteId,server:!!base&&!detached};
 }
 $('ml-project-delete').onclick=async()=>{
  if(projectDeleting||!selectedProjects.size)return;
  const entries=[...selectedProjects].map(key=>projectEntries.get(key)).filter(Boolean),plans=entries.map(e=>projectDeletionPlan(e));
  const descriptions=plans.map(p=>'• '+p.entry.title+(p.server?((p.remote?.role||sharingLinks[p.entry.key]?.role)==='owner'?' — corbeille du serveur'+(p.local?' et de cet ordinateur':''):' — quitter le projet'+(p.local?' et supprimer cette copie locale':'')):' — corbeille de cet ordinateur uniquement'));
  const details=[];
  if(plans.some(p=>p.local))details.push('Les copies locales restent récupérables dans la corbeille de cet ordinateur.');
  if(plans.some(p=>p.server))details.push('Les projets serveur supprimés restent récupérables dans la corbeille du serveur ; leur stockage reste comptabilisé. Les copies déjà téléchargées sur d’autres appareils sont conservées.');
  const actions=[['cancel','Annuler']];
  if(plans.some(p=>p.local&&p.server))actions.push(['local','Supprimer seulement les copies locales']);
  actions.push(['delete','Supprimer les projets']);
  const answer=await modal('Supprimer '+entries.length+' projet(s) ?',descriptions.join('\n')+'\n\n'+details.join('\n'),actions);
  if(!['delete','local'].includes(answer))return;
  // Keep background synchronization out of the local archive/commit transaction.
  await sharingSyncQueue.catch(()=>{});
  if(sharingBusy){$('ml-project-operation').textContent='Une opération est en cours. Réessayez dans un instant.';return;}
  projectDeleting=true;sharingBusy=true;projectSelectionPaint();const failures=[];let deleted=0;
  try{for(const entry of entries){try{
   const plan=projectDeletionPlan(entry,answer==='local');
   if(answer==='local'&&!plan.local)continue;
   if(plan.server){
    if(plan.base!==sharingSession?.base)sharingChooseServer(plan.base);
    await sharingRefresh();const current=sharingState.projects.find(p=>p.id===plan.remoteId);
    // Missing or already trashed remote projects do not block removing the local remnant.
    if(current&&!current.trashedAt){const info=await sharingAPI('/api/info',{anonymous:true});if(!info.capabilities?.projectTrash)throw Error('Ce serveur doit être mis à jour pour supprimer ou quitter un projet.');await sharingAPI('/api/projects/'+plan.remoteId+(current.role==='owner'?'/trash':'/leave'),{method:'POST'});await sharingRefresh();}
   }
   if(plan.local)await projectRemoveLocal(entry.key);
   deleted++;selectedProjects.delete(entry.key);
  }catch(error){failures.push(entry.title+' : '+error.message);}}}
  finally{sharingBusy=false;projectDeleting=false;projectSelectionMode=selectedProjects.size>0;render();storagePaint();}
  $('ml-project-operation').textContent=deleted+' projet(s) supprimé(s).'+(failures.length?'\n'+failures.join('\n'):'');
 };

 $('ml-project-trash').onclick=async()=>{const dialog=$('ml-dialog');$('ml-dialog-title').textContent='Corbeille des projets';$('ml-dialog-message').textContent='Restaurer un projet serveur ne rétablit aucun accès invité. Les fichiers de la corbeille restent comptabilisés dans le stockage.';const content=$('ml-dialog-content');content.replaceChildren();$('ml-dialog-actions').replaceChildren();const close=document.createElement('button');close.type='button';close.className='mc-small';close.textContent='Fermer';close.onclick=()=>dialog.close();$('ml-dialog-actions').append(close);
  const local=await store.setting('project-trash-v1')||[];for(const entry of local){const row=sharingRow(entry.title,'Sur cet ordinateur · '+new Date(entry.deletedAt).toLocaleDateString());const restore=document.createElement('button');restore.type='button';restore.className='mc-small';restore.textContent='Restaurer';restore.onclick=async()=>{restore.disabled=true;try{const folder=await rootDirectory.getDirectoryHandle('.moodboard-corbeille'),file=await Disk.fileOrNull(folder,entry.name);if(!file)throw Error('Copie de corbeille introuvable.');const loaded=await Local.readArchive(file);if(data.projects.some(p=>p.id===loaded.data.projects[0].id))loaded.data=remapProject(loaded.data,true);await integrate(loaded.data,loaded.assets);await store.setting('project-trash-v1',local.filter(e=>e.name!==entry.name));dialog.close();}catch(e){$('ml-dialog-message').textContent=e.message;restore.disabled=false;}};row.append(restore);content.append(row);}
  sharingCaptureActive();for(const connection of serverConnections.values())for(const remote of connection.state?.projects||[]){if(!remote.trashedAt||remote.role!=='owner')continue;const row=sharingRow(remote.title,connection.session.base);row.append(sharingButton('Restaurer',async()=>{if(connection.session.base!==sharingSession?.base)sharingChooseServer(connection.session.base);await sharingAPI('/api/projects/'+remote.id+'/restore',{method:'POST'});await sharingRefresh();const existing=Object.values(sharingLinks).find(l=>l.server===connection.session.base&&l.remoteId===remote.id);if(existing){delete existing.trashedAt;existing.suspended=true;existing.blocked=false;await sharingSaveLinks();openProject(existing.localId);}else{const next=await sharingPull(sharingState.projects.find(p=>p.id===remote.id),null);next.suspended=true;await sharingSaveLinks();}dialog.close();}));content.append(row);}
  if(!content.childElementCount)content.textContent='La corbeille est vide.';dialog.showModal();
 };
