import * as Y from 'yjs';
export {Y};
const clone=x=>structuredClone(x),equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),textFields=new Set(['title','text']),skip=new Set(['id','project','lastOpened','lastBoard','mode','image','fileURL']);
export function encode(doc){return Y.encodeStateAsUpdate(doc);}
export function vector(doc){return Y.encodeStateVector(doc);}
export function delta(doc,state){return Y.encodeStateAsUpdate(doc,state);}
export function apply(doc,bytes){Y.applyUpdate(doc,bytes);}
export function base64(bytes){if(typeof Buffer!=='undefined')return Buffer.from(bytes).toString('base64');let s='';for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(s);}
export function bytes(raw){if(typeof raw!=='string'||raw.length>6*1024*1024||!/^[A-Za-z0-9+/]*={0,2}$/.test(raw))throw Error('État collaboratif incorrect.');return typeof Buffer!=='undefined'?new Uint8Array(Buffer.from(raw,'base64')):Uint8Array.from(atob(raw),c=>c.charCodeAt(0));}
export function load(raw){const doc=new Y.Doc();if(raw)apply(doc,bytes(raw));return doc;}
function table(snapshot){
 const result={project:{},boards:{},nodes:{},links:{}};if(!snapshot?.projects?.length)return result;result.project.main=snapshot.projects[0];
 snapshot.boards.forEach((board,index)=>{result.boards[board.id]={...board,_index:index};(snapshot.nodes[board.id]||[]).forEach((node,i)=>result.nodes[node.id]={...node,_board:board.id,_index:i});for(const link of snapshot.links[board.id]||[])result.links[JSON.stringify([board.id,...link])]={board:board.id,a:link[0],b:link[1]};});return result;
}
function textChange(shared,next,old){
 if(next===old)return;const a=Array.from(old),b=Array.from(next);let start=0,end=0;while(start<a.length&&start<b.length&&a[start]===b[start])start++;while(end<a.length-start&&end<b.length-start&&a[a.length-1-end]===b[b.length-1-end])end++;
 const offset=a.slice(0,start).join('').length,remove=a.slice(start,a.length-end).join('').length,insert=b.slice(start,b.length-end).join('');if(remove)shared.delete(offset,remove);if(insert)shared.insert(offset,insert);
}
function entity(shared,next,previous={}){
 for(const key of new Set([...Object.keys(previous),...Object.keys(next)])){
  if(skip.has(key)||['__proto__','constructor','prototype'].includes(key))continue;
  const value=next[key],old=previous[key];if(equal(value,old))continue;
  if(value===undefined){shared.delete(key);continue;}
  if(key==='items'&&Array.isArray(value)){
   let items=shared.get(key);if(!(items instanceof Y.Map)){items=new Y.Map();shared.set(key,items);}
   const before=new Map((old||[]).map((item,index)=>[item.id||'item-'+index,{...item,_index:index}])),after=new Map(value.map((item,index)=>[item.id||'item-'+index,{...item,_index:index}]));
   for(const id of before.keys())if(!after.has(id))items.delete(id);
   for(const [id,item]of after){let row=items.get(id);if(!(row instanceof Y.Map)){row=new Y.Map();items.set(id,row);}entity(row,item,before.get(id)||{});}continue;
  }
  if(textFields.has(key)&&typeof value==='string'){
   let text=shared.get(key);if(!(text instanceof Y.Text)){text=new Y.Text();shared.set(key,text);}
   textChange(text,value,typeof old==='string'?old:'');
  }else shared.set(key,clone(value));
 }
}
export function updateSnapshot(doc,next,previous=null){
 const after=table(next),before=table(previous);doc.transact(()=>{for(const name of Object.keys(after)){const shared=doc.getMap(name);for(const id of Object.keys(before[name]))if(!(id in after[name]))shared.delete(id);for(const [id,value]of Object.entries(after[name])){let row=shared.get(id);if(!(row instanceof Y.Map)){row=new Y.Map();shared.set(id,row);}entity(row,value,before[name][id]||{});}}});
}
function plain(row){
 if(!(row instanceof Y.Map))throw Error('Élément collaboratif incorrect.');const out={};for(const [key,value]of row){if(['__proto__','constructor','prototype'].includes(key))throw Error('Champ incorrect.');if(value instanceof Y.Text)out[key]=value.toString();else if(key==='items'&&value instanceof Y.Map)out[key]=[...value].map(([id,row])=>({...plain(row),id})).sort(order).map(clean);else out[key]=clone(value);}return out;
}
const order=(a,b)=>(a._index??0)-(b._index??0)||String(a.id).localeCompare(String(b.id));
function clean(value){const out={...value};delete out._index;delete out._board;return out;}
export function snapshot(doc,id='shared'){
 if([...doc.share.keys()].some(key=>!['project','boards','nodes','links'].includes(key)))throw Error('Structure collaborative inconnue.');
 const project={...plain(doc.getMap('project').get('main')),id,mode:'local'},boards=[...doc.getMap('boards')].map(([id,row])=>({...plain(row),id})).sort(order),nodes={},links={};
 for(const board of boards){nodes[board.id]=[];links[board.id]=[];}
 for(const [id,row]of doc.getMap('nodes')){const node={...plain(row),id};if(nodes[node._board])nodes[node._board].push(node);else throw Error('Carte sans canevas.');}
 for(const list of Object.values(nodes)){list.sort(order);for(let i=0;i<list.length;i++)list[i]=clean(list[i]);}
 for(const row of doc.getMap('links').values()){const link=plain(row);if(links[link.board])links[link.board].push([link.a,link.b]);else throw Error('Lien sans canevas.');}
 return {projects:[project],project:id,active:boards[0]?.id||null,boards:boards.map(b=>({...clean(b),project:id})),nodes,links};
}
export function relative(doc,tableName,id,key,index){const value=doc.getMap(tableName).get(id)?.get(key);return value instanceof Y.Text?Y.createRelativePositionFromTypeIndex(value,index):null;}
export function absolute(doc,position){return position?Y.createAbsolutePositionFromRelativePosition(position,doc)?.index:null;}
