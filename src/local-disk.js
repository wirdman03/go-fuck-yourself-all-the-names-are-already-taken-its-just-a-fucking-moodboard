/* A user-selected directory is the only disk location this app can write. */
(function(global){
 'use strict';const L=global.MoodboardLocal;
 function nameFor(project){const slug=project.title.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'-').replace(/^-|-$/g,'').slice(0,48)||'projet';return slug+'-'+project.id.replace(/[^a-zA-Z0-9]/g,'').slice(-10);}
 async function fileOrNull(dir,name){try{return await(await dir.getFileHandle(name)).getFile();}catch(e){if(e.name==='NotFoundError')return null;throw e;}}
 async function writeVerified(dir,name,blob){const handle=await dir.getFileHandle(name,{create:true}),stream=await handle.createWritable({keepExistingData:false});try{await stream.write(blob);await stream.close();}catch(e){try{await stream.abort();}catch{}throw e;}const file=await handle.getFile();if(file.size!==blob.size||await L.sha256(file)!==await L.sha256(blob))throw new Error('La vérification du fichier enregistré a échoué.');return file;}
 async function bindingIn(root,project){let name='moodboard-'+nameFor(project),directory=await root.getDirectoryHandle(name,{create:true});if(await fileOrNull(directory,'projet.moodboard')||await fileOrNull(directory,'projet.secours.moodboard')||await fileOrNull(directory,'.moodboard-supprime.json')){name+='-'+Date.now();directory=await root.getDirectoryHandle(name,{create:true});}return{directory,folderName:name,main:'projet.moodboard',backup:'projet.secours.moodboard',lastHash:null,savedAt:null};}
 async function permission(binding,ask=false){const opts={mode:'readwrite'};if(!binding?.directory)return false;if(typeof binding.directory.queryPermission!=='function')return true;let state=await binding.directory.queryPermission(opts);if(state!=='granted'&&ask)state=await binding.directory.requestPermission(opts);return state==='granted';}
 async function write(binding,archive){
  if(!await permission(binding))throw new Error('Le dossier doit être réautorisé avec le bouton Enregistrer.');
  const original=await fileOrNull(binding.directory,binding.main);let previous=archive;
  if(binding.lastHash){if(!original||await L.sha256(original)!==binding.lastHash)throw new Error('Le fichier sur disque a changé ou manque. Il est préservé ; utilisez Enregistrer sous ou ouvrez sa nouvelle version.');await L.readArchive(original);previous=original;}
  else if(original)throw new Error('Un fichier existe déjà ici. Choisissez un autre dossier pour ne pas l’écraser.');
  // Preserve and verify the last known-good file before committing the new primary.
  await writeVerified(binding.directory,binding.backup,previous);
  await writeVerified(binding.directory,binding.main,archive);
  return{...binding,lastHash:await L.sha256(archive),savedAt:Date.now()};
 }
 global.MoodboardDisk={nameFor,fileOrNull,writeVerified,bindingIn,permission,write};
 if(typeof module!=='undefined')module.exports=global.MoodboardDisk;
})(globalThis);
