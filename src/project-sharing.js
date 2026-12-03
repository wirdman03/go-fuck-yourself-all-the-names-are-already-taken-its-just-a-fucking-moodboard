 // Project storage, invitations and participant rights are separate actions.
 let sharingPanelMode='share',sharingResumeAction=null;
 function sharingRemote(link){return link&&sharingConnection(link)?.state?.projects.find(p=>p.id===link.remoteId);}
 function sharingIsSuspended(link){const remote=sharingRemote(link);return !!link&&link.role==='owner'&&(remote?remote.active===false:!!link.suspended);}
 async function sharingPublishProject(id){
  if(!sharingSession?.token)throw Error('Connectez votre serveur.');
  await sharingRefresh();const link=sharingLinks[id];
  if(link){const remote=sharingRemote(link);if(remote?.role!=='owner')throw Error('Seul le propriétaire peut remettre ce projet en ligne.');if(remote.active)return;
   if(link.revision!==remote.revision&&contentSignature(Local.projectOnly(data,id))!==link.signature)throw Error('Une autre version existe sur le serveur. Vos changements sont conservés : récupérez-la avant de remettre le projet en ligne.');
   await sharingAPI('/api/projects/'+remote.id+'/resume',{method:'POST'});link.suspended=false;link.blocked=false;link.conflict=false;await sharingSaveLinks();await sharingRefresh();await sharingSyncOne(link,sharingRemote(link));await sharingRefresh();
  }else{
   if(!sharingState.user.canCreateProjects)throw Error('Le propriétaire de ce serveur doit vous autoriser à créer des projets en ligne.');
   await flushLocal();const captured=Local.projectOnly(data,id),signature=contentSignature(captured),archive=await archiveFor(id,false,captured),remote=await sharingAPI('/api/projects',{method:'POST',headers:{'Content-Type':'application/x-moodboard+zip'},body:archive});
   sharingLinks[id]={localId:id,server:sharingSession.base,account:sharingSession.user.id,remoteId:remote.id,revision:remote.revision,signature,documentId:remote.live?.documentId,role:'owner',ownerName:remote.owner.name};if(remote.live){const link=sharingLinks[id],doc=Collab.load(remote.live.state);sharingMapIncoming(link,Collab.snapshot(doc,remote.live.documentId));liveClients.set(id,{doc,confirmedState:remote.live.state,serverVector:Collab.bytes(remote.live.vector),baseline:sharingMapSnapshot(captured,remote.live.documentId,link.idMap||{},true),assets:remote.live.assets,remoteId:remote.id,server:sharingSession.base,revision:remote.revision});}await sharingSaveLinks();await sharingRefresh();
  }
  render();sharingSchedule();
 }
 async function sharingSetLocal(id){
  const link=sharingLinks[id],remote=sharingRemote(link);if(!link||sharingIsSuspended(link))return;
  if(remote?.role!=='owner')throw Error('Seul le propriétaire peut suspendre le projet pour tous ses participants.');
  await sharingSynchronize();if(link.conflict)throw Error('Conservez vos changements en attente avant de passer en local.');
  await sharingAPI('/api/projects/'+remote.id,{method:'DELETE'});link.suspended=true;link.blocked=false;await sharingSaveLinks();await sharingRefresh();render();status('Projet local. La version serveur est conservée ; les invitations et accès invités ont été retirés.');
 }
 function sharingToggleProject(id){
  if(sharingBusy)return;
  const link=sharingLinks[id];if(link&&link.server!==sharingSession?.base&&sharingConnection(link)?.session.token){sharingWithServer(link.server,async()=>{if(!sharingIsSuspended(link))await sharingSetLocal(id);else await sharingPublishProject(id);});return;}if(link&&link.role!=='owner'){openProjectSharing(id,'people');return;}
  if(!sharingSession?.token){sharingResumeShare=id;sharingResumeAction='toggle';openConnectionSettings();return;}
  sharingAction(async()=>{if(link&&!sharingIsSuspended(link))await sharingSetLocal(id);else{await sharingPublishProject(id);status('Projet en ligne. Utilisez Partager pour inviter des personnes.');}});
 }
 $('ml-editor-project-state').onclick=()=>sharingToggleProject(data.project);
 $('ml-editor-share').onclick=()=>openProjectSharing(data.project,'share');
 $('ml-editor-people').onclick=()=>openProjectSharing(data.project,'people');
 function openProjectSharing(id,mode='share'){
  if(!data.projects.some(p=>p.id===id))return;const target=sharingLinks[id];if(target&&target.server!==sharingSession?.base&&sharingConnection(target)?.session.token){sharingWithServer(target.server,async()=>openProjectSharing(id,mode));return;}
  sharingPanelProject=id;sharingPanelMode=mode;$('ml-share-message').textContent='';$('ml-share-link').value='';$('ml-share-link-box').hidden=true;sharingPaintProjectPanel(true);
  if(!$('ml-project-sharing').open)$('ml-project-sharing').showModal();
 }
 $('ml-share-close').onclick=()=>$('ml-project-sharing').close();
 $('ml-share-state-toggle').onclick=()=>sharingToggleProject(sharingPanelProject);
 $('ml-share-publish').onclick=()=>sharingToggleProject(sharingPanelProject);
 $('ml-share-detach').onclick=()=>sharingAction(async()=>{if(!confirm('Conserver ce projet comme copie locale indépendante ? Le projet du propriétaire ne sera pas modifié.'))return;delete sharingLinks[sharingPanelProject];await sharingSaveLinks();render();sharingPaintProjectPanel(true);});
 function sharingMemberRow(person,remote){
  const row=document.createElement('div');row.className='ml-member';const avatar=document.createElement('span');avatar.className='ml-member-avatar';sharingAvatar(avatar,person.user);
  const name=document.createElement('span');name.className='ml-member-name';name.textContent=person.user.name+(person.user.id===sharingSession?.user?.id?' (vous)':'');row.append(avatar,name);
  if(remote?.role==='owner'&&person.role!=='owner'&&remote.active){const select=document.createElement('select');select.dataset.memberRole=person.user.id;select.setAttribute('aria-label','Droit de '+person.user.name);for(const [value,label]of[['read','Lecture'],['edit','Lecture-écriture']]){const option=document.createElement('option');option.value=value;option.textContent=label;select.append(option);}select.value=person.role;select.onchange=()=>sharingAction(async()=>{await sharingAPI('/api/projects/'+remote.id+'/members/'+person.user.id,{method:'PUT',json:{role:select.value}});select.blur();await sharingRefresh();sharingPaintProjectPanel(true);});row.append(select,sharingButton('Retirer',async()=>{if(!confirm('Retirer l’accès de '+person.user.name+' à ce projet ?'))return;await sharingAPI('/api/projects/'+remote.id+'/members/'+person.user.id,{method:'DELETE'});await sharingRefresh();sharingPaintProjectPanel(true);}));}
  else{const role=document.createElement('span');role.className='ml-member-role';role.textContent=person.role==='owner'?'Propriétaire':person.role==='edit'?'Lecture-écriture':'Lecture';row.append(role);}return row;
 }
 function sharingPaintFriends(remote){
  const target=$('ml-share-friends-list'),query=$('ml-share-friend-search').value.trim().toLocaleLowerCase('fr');target.replaceChildren();const select=$('ml-share-friend');select.replaceChildren();
  const friends=(sharingState?.friends||[]).filter(f=>(f.name+' '+f.username).toLocaleLowerCase('fr').includes(query));
  for(const friend of friends){const row=document.createElement('div');row.className='ml-member';const avatar=document.createElement('span');avatar.className='ml-member-avatar';sharingAvatar(avatar,friend);const name=document.createElement('span');name.className='ml-member-name';name.textContent=friend.name+' · @'+friend.username;
   const member=remote.members?.some(m=>m.user.id===friend.id),pending=sharingState.invites?.some(i=>i.kind==='project'&&i.recipientId===friend.id&&i.projectId===remote.id&&!i.toMe),button=sharingButton(member?'Participant':pending?'Invitation envoyée':'Inviter',async()=>{await sharingAPI('/api/projects/'+remote.id+'/invites',{method:'POST',json:{friendId:friend.id,role:$('ml-share-role').value}});await sharingRefresh();sharingPaintProjectPanel(true);$('ml-share-message').textContent='Invitation envoyée à '+friend.name+'.';});button.disabled=member||pending;row.append(avatar,name,button);target.append(row);
   if(!member){const o=document.createElement('option');o.value=friend.id;o.textContent=friend.name;select.append(o);}
  }
  if(!friends.length){const p=document.createElement('p');p.className='ml-mail-hint';p.textContent=query?'Aucun ami ne correspond à cette recherche.':'Pas encore d’ami sur ce serveur. Créez un lien ci-dessous pour inviter une personne.';target.append(p);}
 }
 function sharingPaintProjectPanel(force=false){
  const project=data.projects.find(p=>p.id===sharingPanelProject);if(!project)return;const link=sharingLinks[project.id],remote=sharingRemote(link),suspended=sharingIsSuspended(link),online=!!link&&!suspended,owner=!link||link.role==='owner';
  $('ml-share-retain').hidden=!link;$('ml-share-title').textContent=project.title;$('ml-share-eyebrow').textContent=sharingPanelMode==='people'?'PARTICIPANTS DU PROJET':'PARTAGER LE PROJET';$('ml-share-state').textContent=sharingProjectVisual(project.id).label;
  $('ml-share-mode-help').textContent=suspended?'La version serveur est conservée. Remettez le projet en ligne pour inviter à nouveau.':online?(owner?'Passer en local suspend le partage et retire les accès invités.':'Ce projet est partagé par '+link.ownerName+'.'):'Le projet est enregistré sur cet ordinateur.';
  $('ml-share-state-toggle').hidden=!owner;$('ml-share-state-toggle').textContent=online?'Passer en local':'Mettre en ligne';$('ml-share-state-toggle').disabled=sharingBusy;
  $('ml-share-local').hidden=online;$('ml-share-online').hidden=!online;$('ml-share-detach').hidden=!(link?.blocked&&link.role!=='owner');$('ml-share-people').hidden=sharingPanelMode!=='people';
  const canInvite=remote?.active&&remote.role==='owner'&&sharingConnected(link);$('ml-share-invite').hidden=sharingPanelMode==='people'||!canInvite;
  if(!force&&$('ml-project-sharing').contains(document.activeElement)&&document.activeElement.matches('select[data-member-role]'))return;
  const members=$('ml-share-members');members.replaceChildren();if(remote)for(const person of [{user:remote.owner,role:'owner'},...(remote.members||[])])members.append(sharingMemberRow(person,remote));
  if(canInvite)sharingPaintFriends(remote);
 }
 $('ml-share-friend-search').oninput=()=>sharingPaintProjectPanel(true);
 $('ml-share-invite-friend').onclick=()=>sharingAction(async()=>{const link=sharingLinks[sharingPanelProject];await sharingAPI('/api/projects/'+link.remoteId+'/invites',{method:'POST',json:{friendId:$('ml-share-friend').value,role:$('ml-share-role').value}});await sharingRefresh();});
 $('ml-share-create-link').onclick=()=>sharingAction(async()=>{const link=sharingLinks[sharingPanelProject],email=$('ml-share-email');if(email.value&&!email.checkValidity()){email.reportValidity();return;}const created=await sharingAPI('/api/projects/'+link.remoteId+'/links',{method:'POST',json:{role:$('ml-share-link-role').value,email:email.value.trim()||undefined}});$('ml-share-link').value=created.link;$('ml-share-link-box').hidden=false;$('ml-share-message').textContent='Lien prêt. Vous pouvez l’envoyer avec la messagerie de votre choix.';});
 $('ml-share-copy').onclick=()=>sharingAction(async()=>{try{await navigator.clipboard.writeText($('ml-share-link').value);$('ml-share-message').textContent='Lien copié.';}catch{$('ml-share-link').focus();$('ml-share-link').select();$('ml-share-message').textContent='Copiez le lien sélectionné avec ⌘C ou Ctrl+C.';}});
 function sharingDecorateProjectCard(tile,id,remote=null){
  const link=id?sharingLinks[id]:null,info=remote||sharingRemote(link),visual=id?sharingProjectVisual(id):{state:sharingOnline?'online':'offline',label:sharingOnline?'En ligne':'En ligne · indisponible'};
  const footer=document.createElement('div');footer.className='ml-project-footer';const badge=document.createElement('button');badge.type='button';badge.className='ml-project-state';badge.dataset.state=visual.state;badge.setAttribute('aria-label','État du projet '+(info?.title||data.projects.find(p=>p.id===id)?.title||''));const dot=document.createElement('span');dot.className='ml-state-dot';badge.append(dot,document.createTextNode(visual.label));
  async function local(){if(remote?.connectionBase&&remote.connectionBase!==sharingSession?.base){if(sharingBusy)throw Error('Une opération est en cours. Réessayez.');sharingChooseServer(remote.connectionBase);await sharingRefresh();}if(id)return id;const previous=screen,next=await sharingPull(remote,null);if(previous==='home')showHome();return next.localId;}
  badge.onclick=async()=>{try{sharingToggleProject(await local());}catch(e){status(e.message);}};
  const people=document.createElement('span');people.className='ml-project-avatars';people.setAttribute('aria-label',(info?1+(info.members?.length||0):1)+' participant(s)');for(const person of info?[info.owner,...(info.members||[]).map(m=>m.user)].slice(0,4):[localProfile||sharingSession?.user||{name:'Vous'}]){const avatar=document.createElement('span');avatar.className='ml-member-avatar';avatar.title=person.name;sharingAvatar(avatar,person);people.append(avatar);}
  const gear=document.createElement('button');gear.type='button';gear.className='mc-project-settings';gear.setAttribute('aria-label','Paramètres du projet '+(info?.title||data.projects.find(p=>p.id===id)?.title||''));gear.append(icon('settings'));gear.onclick=async()=>{try{openProjectSharing(await local());}catch(e){status(e.message);}};footer.append(badge,people);tile.append(footer,gear);
 }

 function sharingPaintFriendsSettings(){const target=$('ml-friends-simple');target.replaceChildren();$('ml-friends-new-link').disabled=!sharingOnline;if(!sharingOnline){target.textContent='Connectez votre serveur pour retrouver vos amis.';return;}const query=$('ml-friends-search').value.toLocaleLowerCase('fr');for(const friend of sharingState.friends.filter(f=>(f.name+' '+f.username).toLocaleLowerCase('fr').includes(query))){const row=document.createElement('div');row.className='ml-sharing-row';const title=document.createElement('strong');title.textContent=friend.name+' · @'+friend.username;row.append(title);if(sharingState.user.admin){const label=document.createElement('label');label.className='ml-friend-permission';const input=document.createElement('input');input.type='checkbox';input.checked=!!friend.canCreateProjects;input.setAttribute('aria-label','Autoriser '+friend.name+' à créer des projets');input.onchange=()=>sharingAction(async()=>{await sharingAPI('/api/friends/'+friend.id+'/permissions',{method:'PUT',json:{canCreateProjects:input.checked}});await sharingRefresh();$('ml-friends-message').textContent='Autorisation mise à jour.';});label.append(input,document.createTextNode('Peut créer des projets sur mon serveur'));row.append(label);}row.append(sharingButton('Retirer cet ami',async()=>{if(!confirm('Retirer cet ami et ses accès à vos projets ?'))return;await sharingAPI('/api/friends/'+friend.id,{method:'DELETE'});await sharingRefresh();}));target.append(row);}}
 $('ml-friends-search').oninput=sharingPaintFriendsSettings;
 $('ml-friends-new-link').onclick=()=>sharingAction(async()=>{const created=await sharingAPI('/api/friend-invites',{method:'POST',json:{}});$('ml-friends-created').value=created.link;$('ml-friends-created').hidden=false;$('ml-friends-created').focus();$('ml-friends-created').select();$('ml-friends-message').textContent='Copiez ce lien et envoyez-le en privé. Il ne donne accès à aucun projet à lui seul.';});

 async function sharingIndependentCopy(id=data.project){const project=data.projects.find(p=>p.id===id);if(!project)throw Error('Ouvrez d’abord la copie déjà reçue de ce projet.');const snapshot=remapProject(Local.projectOnly(data,id),true);snapshot.projects[0].title=(project.title.slice(0,970)+' · copie locale');await integrate(snapshot,null,false);await saveToDisk(snapshot.project,true);if($('ml-project-sharing').open)$('ml-project-sharing').close();closeFiles();status('Copie locale indépendante enregistrée avec ses médias. Fichier → Exporter une copie pour l’envoyer par e-mail ou clé USB.');return snapshot.project;}
 for(const id of ['ml-independent-copy','ml-share-independent'])$(id).onclick=async()=>{try{await sharingIndependentCopy(id==='ml-share-independent'?sharingPanelProject:data.project);}catch(e){await notice('Copie locale non créée',e.message+' La version déjà reçue est conservée.');}};

 async function sharingRetainLocally(link){const p=data.projects.find(p=>p.id===link.localId);if(!p)return;delete sharingLinks[link.localId];liveClients.delete(link.localId);p.retainedCopy=true;await sharingSaveLinks();generation++;await flushLocal({checkpoint:true});await saveToDisk(p.id,false).catch(()=>{});if(screen==='home'||data.project===p.id)render();status('Le partage est arrêté ou votre accès a été retiré. Votre copie synchronisée est conservée comme projet local indépendant, avec les médias reçus.');}
 $('ml-retained-copy-create').onclick=async()=>{if(!sharingLinks[data.project]){openProjectSharing(data.project);return;}try{await sharingIndependentCopy();}catch(e){await notice('Copie locale non créée',e.message);}};

 $('ml-retained-copy-resume').onclick=()=>sharingAction(async()=>{
  const id=data.project,link=sharingLinks[id];if(!link)return;
  if(!sharingConnection(link)?.session.token){openConnectionSettings();return;}
  if(link.server!==sharingSession?.base)sharingChooseServer(link.server);
  await sharingRefresh();const remote=sharingRemote(link);if(!remote?.active)throw Error('Ce projet ne fournit plus d’accès en ligne. Votre copie reste conservée.');
  if(!link.conflict||await sharingRecoverCompatible(link,remote,true)){await sharingSyncOne(link,remote);sharingPaintChrome();return;}
  const choice=await modal('Conserver les deux versions','Des changements existent sur cet appareil et sur le serveur. Une copie locale indépendante de votre travail sera enregistrée avant d’ouvrir la version en ligne. Aucun changement local ne sera envoyé à la place du travail du serveur.',[['cancel','Annuler'],['preserve','Conserver ma copie et ouvrir le serveur']]);
  if(choice!=='preserve')return;
  await sharingIndependentCopy(id);await sharingPull(remote,link,true,true);await flushLocal();await saveToDisk(id,true);sharingPaintChrome();status('Votre travail est conservé dans une copie locale indépendante ; le projet en ligne est de nouveau ouvert.');
 });
