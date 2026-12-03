/* Portable card structure. Media remain content-addressed in the local asset store. */
(function(global){
 'use strict';
 const clone=value=>structuredClone(value);
 function capture(data,ids){
  const Local=global.MoodboardLocal,source=Local.clean(data),rows=source.nodes[source.active]||[],chosen=new Set(ids),byId=new Map(rows.map(n=>[n.id,n]));
  const roots=rows.filter(n=>{if(!chosen.has(n.id))return false;let parent=byId.get(n.parent);while(parent){if(chosen.has(parent.id))return false;parent=byId.get(parent.parent);}return true;});
  if(!roots.length)throw Error('Sélectionnez une ou plusieurs cartes à copier.');
  const keep=new Set(roots.map(n=>n.id)),children=new Map();for(const n of rows)if(n.parent){if(!children.has(n.parent))children.set(n.parent,[]);children.get(n.parent).push(n.id);}const queue=[...keep];for(let at=0;at<queue.length;at++)for(const id of children.get(queue[at])||[])if(!keep.has(id)){keep.add(id);queue.push(id);}
  const root=source.boards.find(b=>b.id===source.active),project=source.projects.find(p=>p.id===root.project),boards=[{...root,parent:null}],nodes={},links={};
  nodes[root.id]=rows.filter(n=>keep.has(n.id));links[root.id]=source.links[root.id].filter(([a,b])=>keep.has(a)&&keep.has(b));
  for(const n of nodes[root.id].filter(n=>roots.some(r=>r.id===n.id))){let parent=byId.get(n.parent);while(parent){n.x+=parent.x;n.y+=parent.y+84;parent=byId.get(parent.parent);}delete n.parent;delete n.order;}
  function include(id){const b=source.boards.find(b=>b.id===id);if(!b||boards.some(b=>b.id===id))return;boards.push(b);nodes[id]=source.nodes[id];links[id]=source.links[id];for(const n of nodes[id])if(n.type==='board')include(n.target);}
  for(const n of nodes[root.id])if(n.type==='board')include(n.target);
  return Local.validate({projects:[project],project:project.id,boards,active:root.id,nodes,links});
 }
 function paste(data,snapshot,point,uid){
  const Local=global.MoodboardLocal,incoming=Local.clean(snapshot),next=Local.clean(data),destination=next.boards.find(b=>b.id===next.active);
  if(!destination)throw Error('Ouvrez un canevas pour coller les cartes.');
  const root=incoming.active,map=new Map();for(const b of incoming.boards)map.set(b.id,b.id===root?destination.id:uid('canvas'));for(const rows of Object.values(incoming.nodes))for(const n of rows)map.set(n.id,uid('card'));
  const roots=incoming.nodes[root].filter(n=>!n.parent),minX=Math.min(...roots.map(n=>n.x)),minY=Math.min(...roots.map(n=>n.y));
  for(const b of incoming.boards){const id=map.get(b.id);if(b.id!==root){next.boards.push({...b,id,parent:map.get(b.parent),project:destination.project});next.nodes[id]=[];next.links[id]=[];}
   for(const n of incoming.nodes[b.id]){const card={...n,id:map.get(n.id)};if(n.parent)card.parent=map.get(n.parent);if(n.type==='board')card.target=map.get(n.target);if(b.id===root&&!n.parent){card.x=point.x+n.x-minX;card.y=point.y+n.y-minY;}next.nodes[id].push(card);}
   next.links[id].push(...incoming.links[b.id].map(pair=>pair.map(id=>map.get(id))));
  }
  Local.validate(next);return{data:next,ids:roots.map(n=>map.get(n.id))};
 }
 function alignment(moving,others,threshold){
  let xHit=null,yHit=null;
  for(const box of others){
   for(const a of [moving.x,moving.x+moving.w/2,moving.x+moving.w])for(const b of [box.x,box.x+box.w/2,box.x+box.w]){const delta=b-a;if(Math.abs(delta)<=threshold&&(!xHit||Math.abs(delta)<Math.abs(xHit.delta)))xHit={delta,at:b,box};}
   for(const a of [moving.y,moving.y+moving.h/2,moving.y+moving.h])for(const b of [box.y,box.y+box.h/2,box.y+box.h]){const delta=b-a;if(Math.abs(delta)<=threshold&&(!yHit||Math.abs(delta)<Math.abs(yHit.delta)))yHit={delta,at:b,box};}
  }
  const dx=xHit?.delta||0,dy=yHit?.delta||0,guides=[];
  if(xHit)guides.push({axis:'x',at:xHit.at,start:Math.min(moving.y+dy,xHit.box.y)-20,end:Math.max(moving.y+dy+moving.h,xHit.box.y+xHit.box.h)+20});
  if(yHit)guides.push({axis:'y',at:yHit.at,start:Math.min(moving.x+dx,yHit.box.x)-20,end:Math.max(moving.x+dx+moving.w,yHit.box.x+yHit.box.w)+20});
  return{dx,dy,guides};
 }
 const api={capture,paste,alignment};global.MoodboardSelection=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
