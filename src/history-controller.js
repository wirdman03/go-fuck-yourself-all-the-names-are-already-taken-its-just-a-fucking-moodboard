 const editHistory=new MoodboardHistory.History();let historyApplying=false,historyPaused=false,historyQueue=Promise.resolve();
 function observeHistory(id){if(data.projects.some(p=>p.id===id))editHistory.observe(Local.projectOnly(data,id));historyPaint();}
 function historyPaint(){for(const [id,direction]of [['mc-undo','undo'],['mc-redo','redo']])$(id).disabled=screen!=='editor'||sharingReadOnly()||!editHistory.available(data.project,direction);}
 function recordEditHistory(){if(historyPaused)return;if(screen!=='editor'||!data.project)return;const snapshot=Local.projectOnly(data,data.project);if(historyApplying){editHistory.observe(snapshot);return;}const active=document.activeElement,card=active?.closest('.mc-node[data-id]'),key=active?.dataset.textKey,group=card&&key?'text:'+card.dataset.id+':'+key:active?.classList.contains('mc-nav-rename')?'rename':null;editHistory.record(snapshot,group);historyPaint();}
 function requestHistory(direction){
  const editing=document.activeElement?.closest('input,textarea,[contenteditable=true]');if(editing){document.execCommand(direction==='redo'?'redo':'undo');return;}
  historyQueue=historyQueue.catch(()=>{}).then(async()=>{while(sharingBusy)await new Promise(resolve=>setTimeout(resolve,40));if(screen!=='editor'||sharingReadOnly())return;await sharingAction(async()=>{
   const id=data.project,transaction=editHistory.prepare(Local.projectOnly(data,id),direction);if(!transaction)return;const keep=new Set(data.boards.filter(b=>b.project===id).map(b=>b.id)),next=Local.clean(data),desired=transaction.data;
   next.projects=next.projects.filter(p=>p.id!==id).concat(desired.projects);next.boards=next.boards.filter(b=>!keep.has(b.id)).concat(desired.boards);for(const key of keep){delete next.nodes[key];delete next.links[key];}Object.assign(next.nodes,desired.nodes);Object.assign(next.links,desired.links);next.active=desired.active;next.project=id;Local.validate(next);
   root.inert=true;historyApplying=true;try{const hydrated=await hydrate(next);transaction.commit();data=hydrated;selected=null;selectedIds.clear();render();save();await flushLocal();status(direction==='redo'?'Action rétablie.':'Action annulée.');}finally{historyApplying=false;root.inert=false;historyPaint();}
  });});
 }
 $('mc-undo').onclick=()=>requestHistory('undo');$('mc-redo').onclick=()=>requestHistory('redo');
 window.moodboardDesktop?.onEditorCommand?.(command=>requestHistory(command));
