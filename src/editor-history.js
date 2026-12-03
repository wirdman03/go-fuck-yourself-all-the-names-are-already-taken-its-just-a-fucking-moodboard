/* Session history with conditional patches: never undo another participant's edits. */
(function(global){
 'use strict';
 const clone=value=>structuredClone(value),own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),forbidden=new Set(['__proto__','prototype','constructor']);
 function model(snapshot){const d=global.MoodboardLocal.clean(snapshot),project=clone(d.projects[0]),boards={},nodes={},order={};delete project.lastOpened;delete project.lastBoard;for(const b of d.boards){boards[b.id]=b;order[b.id]=d.nodes[b.id].map(n=>n.id);for(const n of d.nodes[b.id])nodes[n.id]={owner:b.id,node:n};}return{project,boards,boardOrder:d.boards.map(b=>b.id),nodes,order,links:d.links};}
 function changes(before,after,path=[],result=[]){
  if(equal(before,after))return result;
  if(plain(before)&&plain(after)){for(const key of new Set([...Object.keys(before),...Object.keys(after)])){if(forbidden.has(key))continue;const a=own(before,key),b=own(after,key);if(a&&b)changes(before[key],after[key],path.concat(key),result);else result.push({path:path.concat(key),beforeExists:a,afterExists:b,...(a?{before:clone(before[key])}:{}),...(b?{after:clone(after[key])}:{})});}}
  else result.push({path,beforeExists:true,afterExists:true,before:clone(before),after:clone(after)});return result;
 }
 function read(root,path){let value=root;for(const key of path){if(forbidden.has(key)||!plain(value)||!own(value,key))return{exists:false};value=value[key];}return{exists:true,value};}
 function matches(found,exists,value){return found.exists===exists&&(!exists||equal(found.value,value));}
 function write(root,path,exists,value){let at=root;for(const key of path.slice(0,-1)){if(forbidden.has(key))throw Error('Chemin d’historique incorrect.');if(!plain(at[key]))at[key]={};at=at[key];}const key=path.at(-1);if(forbidden.has(key))throw Error('Chemin d’historique incorrect.');if(exists)at[key]=clone(value);else delete at[key];}
 function snapshotFrom(current,value){const project={...value.project},before=current.projects[0];for(const key of ['lastOpened','lastBoard'])if(own(before,key))project[key]=before[key];const boards=value.boardOrder.map(id=>value.boards[id]).filter(Boolean),nodes={};for(const b of boards){const order=value.order[b.id]||[];nodes[b.id]=order.filter(id=>value.nodes[id]?.owner===b.id).map(id=>value.nodes[id].node);for(const [id,entry]of Object.entries(value.nodes))if(entry.owner===b.id&&!order.includes(id))nodes[b.id].push(entry.node);}
  const active=boards.some(b=>b.id===current.active)?current.active:boards.find(b=>!b.parent)?.id||boards[0]?.id||null;if(!boards.some(b=>b.id===project.lastBoard))project.lastBoard=active;const result={projects:[project],project:project.id,boards,nodes,links:value.links,active};global.MoodboardLocal.validate(result);return result;
 }
 class History{
  constructor(){this.projects=new Map();this.limit=50;this.maxBytes=8*1024*1024;}
  state(id){let state=this.projects.get(id);if(!state){if(this.projects.size>=8)this.projects.delete(this.projects.keys().next().value);state={current:null,past:[],future:[]};this.projects.set(id,state);}return state;}
  observe(snapshot){this.state(snapshot.projects[0].id).current=model(snapshot);}
  reset(id){if(id)this.projects.delete(id);else this.projects.clear();}
  available(id,direction){return(this.projects.get(id)?.[direction==='redo'?'future':'past'].length||0)>0;}
  record(snapshot,group=null,now=Date.now()){
   const state=this.state(snapshot.projects[0].id),next=model(snapshot);if(!state.current){state.current=next;return;}const patch=changes(state.current,next);state.current=next;if(!patch.length)return;state.future=[];
   const last=state.past.at(-1),paths=patch.map(p=>JSON.stringify(p.path)).sort().join('|');
   if(group&&last?.group===group&&now-last.time<800&&last.paths===paths){const old=new Map(last.patch.map(p=>[JSON.stringify(p.path),p]));last.patch=patch.map(p=>({...p,beforeExists:old.get(JSON.stringify(p.path)).beforeExists,before:old.get(JSON.stringify(p.path)).before}));last.time=now;last.patch=last.patch.filter(p=>p.beforeExists!==p.afterExists||!equal(p.before,p.after));if(!last.patch.length)state.past.pop();}
   else state.past.push({patch,group,time:now,paths});
   while(state.past.length>this.limit||state.past.length&&JSON.stringify(state.past).length>this.maxBytes)state.past.shift();
  }
  prepare(snapshot,direction='undo'){
   const state=this.state(snapshot.projects[0].id),stack=direction==='redo'?state.future:state.past,entry=stack.at(-1);if(!entry)return null;const next=model(snapshot),undo=direction!=='redo';
   for(const patch of entry.patch){const expected=undo?'after':'before',desired=undo?'before':'after',found=read(next,patch.path);if(matches(found,patch[desired+'Exists'],patch[desired]))continue;if(!matches(found,patch[expected+'Exists'],patch[expected]))throw Error('Cette action touche un élément modifié depuis par ailleurs. Ses changements sont conservés ; l’annulation n’a pas été appliquée.');write(next,patch.path,patch[desired+'Exists'],patch[desired]);}
   const data=snapshotFrom(snapshot,next);let committed=false;return{data,commit:()=>{if(committed||stack.at(-1)!==entry)throw Error('Historique modifié pendant la reprise.');committed=true;stack.pop();(undo?state.future:state.past).push(entry);state.current=next;}};
  }
 }
 const api={History};global.MoodboardHistory=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
