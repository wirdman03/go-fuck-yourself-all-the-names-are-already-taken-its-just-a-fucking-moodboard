 // Clipboard events preserve native text editing and work with the desktop Edit menu.
 const cardClipboardType='application/x-moodboard-cards+json';let pasteCount=0,cardPasteBusy=false;
 function clipboardEditing(target){return !!target?.closest?.('input,textarea,[contenteditable=true],dialog,.mc-dialog-layer');}
 function captureCards(){const snapshot=MoodboardSelection.capture(data,selectedIds);pasteCount=0;return JSON.stringify({format:'moodboard-cards',version:1,data:snapshot});}
 async function pasteCards(snapshot){
  if(cardPasteBusy||!storageReady||screen!=='editor'||sharingReadOnly())return;cardPasteBusy=true;root.inert=true;
  try{Local.validate(snapshot);for(const id of Local.assetIds(snapshot))await assetURL(id);const viewport=$('mc-viewport'),offset=28*(++pasteCount),roots=snapshot.nodes[snapshot.active].filter(n=>!n.parent),sourceHere=snapshot.active===data.active,point=sourceHere?{x:Math.min(...roots.map(n=>n.x))+offset,y:Math.min(...roots.map(n=>n.y))+offset}:{x:(viewport.clientWidth/2-view.x)/view.k,y:(viewport.clientHeight/2-view.y)/view.k};
   const result=MoodboardSelection.paste(data,snapshot,point,uid);data=await hydrate(result.data);render();setSelection(result.ids);save();await flushLocal();status(result.ids.length+' carte(s) collée(s) · copie indépendante.');
  }catch(error){await notice('Collage impossible',error.message+' Pour transférer des médias entre deux installations distinctes, ouvrez un export .moodboard avec ses fichiers.');}
  finally{root.inert=false;cardPasteBusy=false;}
 }
 document.addEventListener('copy',event=>{if(screen!=='editor'||clipboardEditing(event.target)||!selectedIds.size||!event.clipboardData)return;try{const text=captureCards();event.clipboardData.setData(cardClipboardType,text);event.clipboardData.setData('text/plain',text);event.preventDefault();status(selectedIds.size+' carte(s) copiée(s) · collez avec ⌘V ou Ctrl+V.');}catch(error){status(error.message);}});
 document.addEventListener('paste',event=>{if(screen!=='editor'||clipboardEditing(event.target)||sharingReadOnly())return;const raw=event.clipboardData?.getData(cardClipboardType)||event.clipboardData?.getData('text/plain');if(!raw||raw.length>32*1024*1024)return;let record;try{record=JSON.parse(raw);}catch{return;}if(record?.format!=='moodboard-cards'||record.version!==1)return;event.preventDefault();pasteCards(record.data);});
