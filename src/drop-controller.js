 function externalFiles(event){return [...(event.dataTransfer?.types||[])].includes('Files');}
 function clearExternalDrop(){root.classList.remove('ml-file-drag');root.querySelectorAll('.mc-drop-target').forEach(el=>el.classList.remove('mc-drop-target'));}
 function externalDestination(event){const hit=event.target.closest?.('.mc-node[data-id]'),n=hit&&node(hit.dataset.id),rect=$('mc-viewport').getBoundingClientRect();return{owner:n?.type==='board'?n.target:data.active,parent:n?.type==='pile'?n.id:null,point:{x:Math.max(20,(event.clientX-rect.left-view.x)/view.k),y:Math.max(45,(event.clientY-rect.top-view.y)/view.k)}};}
 document.addEventListener('dragover',event=>{if(!externalFiles(event))return;event.preventDefault();event.dataTransfer.dropEffect=storageReady&&!sharingReadOnly()?'copy':'none';if(!storageReady||screen!=='editor'||sharingReadOnly())return;root.classList.add('ml-file-drag');root.querySelectorAll('.mc-drop-target').forEach(el=>el.classList.remove('mc-drop-target'));const n=event.target.closest?.('.mc-node[data-id]'),card=n&&node(n.dataset.id);if(card&&['pile','board'].includes(card.type))n.classList.add('mc-drop-target');},true);
 document.addEventListener('dragleave',event=>{if(!event.relatedTarget)clearExternalDrop();},true);
 document.addEventListener('dragend',clearExternalDrop,true);
 document.addEventListener('drop',event=>{
  if(!externalFiles(event))return;
  event.preventDefault();event.stopPropagation();clearExternalDrop();
  const files=Array.from(event.dataTransfer.files),directory=Array.from(event.dataTransfer.items||[]).some(item=>item.webkitGetAsEntry?.()?.isDirectory),placement=externalDestination(event);
  if(!storageReady){notice('Choisir votre dossier','Choisissez d’abord votre dossier de projets.');return;}
  if(directory){notice('Déposer des fichiers','Déposez directement les images, vidéos et documents. Les dossiers complets ne sont pas importés.');return;}
  if(!files.length)return;
  if(files.some(file=>/\.moodboard$/i.test(file.name))){if(files.some(file=>!/\.moodboard$/i.test(file.name))){notice('Importer des projets','Déposez les fichiers .moodboard séparément des médias.');return;}(async()=>{for(const file of files)await openProjectFile(file);})().catch(e=>notice('Ouverture impossible',e.message));return;}
  if(screen!=='editor'||!board(data.active)){notice('Ouvrez un projet','Créez ou ouvrez un projet, puis déposez vos fichiers sur son canevas.');return;}
  if(sharingReadOnly()){notice('Projet en consultation','Ce projet est en lecture seule ou le serveur est indisponible. Aucun fichier n’a été ajouté.');return;}
  if(event.target.closest?.('dialog'))return;
  importMedia(files,'auto',placement);
 },true);
