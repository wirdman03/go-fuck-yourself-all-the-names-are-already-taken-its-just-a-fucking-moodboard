 // Every connected editor works against one persistent CRDT document on the server.
 const Collab=window.MoodboardCollaboration,liveClients=new Map();
 function sharingMapSnapshot(snapshot,projectId,mapping={},reverse=false){
  const out=structuredClone(snapshot),map=reverse?Object.fromEntries(Object.entries(mapping).map(([a,b])=>[b,a])):mapping;
  const id=value=>value==null?value:map[value]||value;out.projects[0].id=projectId;out.project=projectId;out.active=id(out.active);const nodes={},links={};
  for(const board of out.boards){const old=board.id;board.id=id(old);board.parent=id(board.parent);board.project=projectId;nodes[board.id]=(out.nodes[old]||[]).map(n=>({...n,id:id(n.id),...(n.parent?{parent:id(n.parent)}:{}),...(n.target?{target:id(n.target)}:{})}));links[board.id]=(out.links[old]||[]).map(edge=>edge.map(id));}
  out.nodes=nodes;out.links=links;return out;
 }
 function sharingWireSnapshot(link){return sharingMapSnapshot(Local.projectOnly(data,link.localId),link.documentId||'shared',link.idMap||{},true);}
 function sharingMapIncoming(link,snapshot){
  link.idMap||={};const occupied=new Set(data.boards.filter(b=>b.project!==link.localId).flatMap(b=>[b.id,...(data.nodes[b.id]||[]).map(n=>n.id)]));
  for(const id of [...snapshot.boards.map(b=>b.id),...Object.values(snapshot.nodes).flat().map(n=>n.id)])if(!link.idMap[id])link.idMap[id]=occupied.has(id)?uid('shared'):id;
  return sharingMapSnapshot(snapshot,link.localId,link.idMap);
 }
 function sharingCaptureCaret(link,doc){
  const element=document.activeElement,card=element?.closest('.mc-node[data-id]'),key=element?.dataset.textKey;if(!card||!key)return null;
  let start,end;if(element instanceof HTMLTextAreaElement||element instanceof HTMLInputElement){start=element.selectionStart;end=element.selectionEnd;}else{const selection=window.getSelection();if(!selection?.rangeCount||!element.contains(selection.anchorNode))return null;const range=selection.getRangeAt(0),before=document.createRange();before.selectNodeContents(element);before.setEnd(range.startContainer,range.startOffset);start=before.toString().length;end=start+range.toString().length;}
  const local=node(card.dataset.id),inverse=Object.fromEntries(Object.entries(link.idMap||{}).map(([a,b])=>[b,a])),wireId=inverse[local.id]||local.id,field=key==='caption'?'title':key,table=local.type==='board'&&field==='title'?'boards':'nodes',entity=table==='boards'?(inverse[local.target]||local.target):wireId;
  return {id:local.id,key,start,end,relativeStart:Collab.relative(doc,table,entity,field,start),relativeEnd:Collab.relative(doc,table,entity,field,end)};
 }
 function sharingRestoreCaret(caret,doc){
  if(!caret)return;const el=root.querySelector('.mc-node[data-id="'+CSS.escape(caret.id)+'"] [data-text-key="'+CSS.escape(caret.key)+'"]');if(!el)return;const start=Collab.absolute(doc,caret.relativeStart)??caret.start,end=Collab.absolute(doc,caret.relativeEnd)??caret.end;el.focus({preventScroll:true});
  if(el instanceof HTMLTextAreaElement||el instanceof HTMLInputElement){el.setSelectionRange(Math.min(start,el.value.length),Math.min(end,el.value.length));return;}
  const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),points=[];let text;while(text=walker.nextNode())points.push(text);if(!points.length)return;function point(index){for(const node of points){if(index<=node.length)return[node,index];index-=node.length;}return[points.at(-1),points.at(-1).length];}const a=point(start),b=point(end),range=document.createRange();range.setStart(...a);range.setEnd(...b);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
 }
 function sharingInstallLive(link,client,confirmed,caret=null){
  const incoming=sharingMapIncoming(link,Collab.snapshot(client.doc,link.documentId)),before=Local.projectOnly(data,link.localId),unchanged=contentSignature(before)===contentSignature(incoming);
  link.signature=contentSignature(sharingMapIncoming(link,confirmed));client.baseline=Collab.snapshot(client.doc,link.documentId);
  if(unchanged)return;
  const previous={project:data.project,active:data.active,screen,view:{...view},selected,selection:[...selectedIds]},keep=new Set(data.boards.filter(b=>b.project===link.localId).map(b=>b.id)),projectBefore=data.projects.find(p=>p.id===link.localId);
  incoming.projects[0].lastOpened=projectBefore?.lastOpened;incoming.projects[0].lastBoard=projectBefore?.lastBoard;
  const next=Local.clean(data);next.projects=next.projects.filter(p=>p.id!==link.localId).concat(incoming.projects);next.boards=next.boards.filter(b=>!keep.has(b.id)).concat(incoming.boards);for(const id of keep){delete next.nodes[id];delete next.links[id];}Object.assign(next.nodes,incoming.nodes);Object.assign(next.links,incoming.links);if(previous.project===link.localId&&!next.boards.some(b=>b.id===previous.active))next.active=incoming.active;Local.validate(next);
  for(const rows of Object.values(next.nodes))for(const node of rows)if(node.assetId){const url=assetURLs.get(node.assetId);if(!url)throw Error('Média en cours de chargement.');if(node.type==='image')node.image=url;else node.fileURL=url;}
  sharingApplying=true;try{data=next;generation++;screen=previous.screen;data.project=previous.project;if(board(previous.active))data.active=previous.active;selected=node(previous.selected)?.id||null;selectedIds.clear();for(const id of previous.selection)if(node(id))selectedIds.add(id);render();view=previous.view;transform();sharingRestoreCaret(caret,client.doc);}finally{sharingApplying=false;observeHistory(link.localId);storagePaint();}
 }
 let liveComposing=false;root.addEventListener('compositionstart',()=>liveComposing=true,true);root.addEventListener('compositionend',()=>{liveComposing=false;sharingSchedule();},true);
 async function sharingReceiveLive(link,client,response){
  const received=Collab.load(response.state);await sharingDownloadLiveAssets(link,{doc:received,assets:response.assets});
  const local=sharingWireSnapshot(link);Collab.updateSnapshot(client.doc,local,client.baseline);client.baseline=local;const caret=sharingCaptureCaret(link,client.doc);
  Collab.apply(client.doc,Collab.bytes(response.state));client.confirmedState=response.state;client.serverVector=Collab.bytes(response.vector);client.assets=response.assets;client.revision=response.revision;link.revision=response.revision;
  sharingInstallLive(link,client,Collab.snapshot(received,link.documentId),caret);await flushLocal();await sharingSaveLinks();
 }
 async function sharingLiveSync(link,remote){
  if(liveComposing||drag)return;
  let client=liveClients.get(link.localId);
  if(!client||client.remoteId!==link.remoteId||client.server!==link.server){
   const response=await sharingAPI('/api/projects/'+link.remoteId+'/live');link.documentId=response.documentId;const doc=Collab.load(response.state),wire=Collab.snapshot(doc,link.documentId);
   if(!link.idMap){link.idMap={};const localBoards=data.boards.filter(b=>b.project===link.localId);wire.boards.forEach((b,i)=>{if(localBoards[i]){link.idMap[b.id]=localBoards[i].id;(wire.nodes[b.id]||[]).forEach((n,j)=>{const local=data.nodes[localBoards[i].id]?.[j];if(local)link.idMap[n.id]=local.id;});}});}
   const current=sharingWireSnapshot(link),clean=contentSignature(Local.projectOnly(data,link.localId))===link.signature;
   client={doc,confirmedState:response.state,serverVector:Collab.bytes(response.vector),baseline:clean?current:sharingMapSnapshot(JSON.parse(link.signature),link.documentId,link.idMap||{},true),assets:response.assets,remoteId:link.remoteId,server:link.server,revision:response.revision};liveClients.set(link.localId,client);
   await sharingReceiveLive(link,client,response);
  }
  const local=sharingWireSnapshot(link);Collab.updateSnapshot(client.doc,local,client.baseline);client.baseline=local;
  if(remote.revision!==client.revision){const response=await sharingAPI('/api/projects/'+link.remoteId+'/live');await sharingReceiveLive(link,client,response);}
  const update=Collab.delta(client.doc,client.serverVector);
  if(update.length>2){
   if(remote.role==='read')throw Error('Ce projet est en lecture seule.');
   const pending=Collab.snapshot(client.doc,link.documentId);for(const id of Local.assetIds(pending))if(!client.assets[id]){const asset=await store.get('assets',id);if(!asset)throw Error('Un fichier du projet est absent.');await sharingAPI('/api/projects/'+link.remoteId+'/assets/'+id,{method:'PUT',headers:{'Content-Type':asset.mime,'X-Moodboard-Name':encodeURIComponent(asset.name)},body:asset.blob});client.assets[id]={id,name:asset.name,mime:asset.mime,size:asset.blob.size};}
   const response=await sharingAPI('/api/projects/'+link.remoteId+'/updates',{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:update});await sharingReceiveLive(link,client,response);
  }else{await sharingDownloadLiveAssets(link,client);const current=sharingWireSnapshot(link);Collab.updateSnapshot(client.doc,current,client.baseline);client.baseline=current;const caret=sharingCaptureCaret(link,client.doc);sharingInstallLive(link,client,Collab.snapshot(Collab.load(client.confirmedState),link.documentId),caret);await flushLocal();await sharingSaveLinks();}
 }
 async function sharingDownloadLiveAssets(link,client){for(const id of Local.assetIds(Collab.snapshot(client.doc,link.documentId))){if(!await store.get('assets',id)){const meta=client.assets[id];if(!meta)throw Error('Média du projet absent.');const response=await sharingAPI('/api/projects/'+link.remoteId+'/assets/'+id,{raw:true}),blob=await response.blob();if(await Local.sha256(blob)!==id)throw Error('Contrôle d’intégrité du média en échec.');await store.putAsset(new File([blob],meta.name,{type:meta.mime}));}await assetURL(id);}}
