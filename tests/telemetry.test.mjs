import {test} from 'node:test';import assert from 'node:assert/strict';
import {Telemetry} from '../server/telemetry.mjs';
import {EventEmitter} from 'node:events';
test('Observation counts actual payload bytes, separates accounts and expires activity without exporting private content',()=>{
 let now=1000000;const meter=new Telemetry({clock:()=>now});
 const request={},response=new EventEmitter();response.write=()=>true;response.end=()=>response;
 meter.begin(request,response);meter.account(request,{id:'real-private-id',name:'Camille',email:'private@example.invalid',password:'secret'});
 meter.count(request,'upBytes',17);response.write('é');response.end(Buffer.from([1,2,3]));response.emit('finish');
 const snapshot=meter.snapshot();assert.equal(snapshot.total.downBytes,5);assert.equal(snapshot.total.upBytes,17);assert.equal(snapshot.users.length,1);assert.equal(snapshot.users[0].openRequests,0);assert.equal(snapshot.users[0].name,'Camille');
 const serialized=JSON.stringify(snapshot);for(const privateValue of ['real-private-id','private@example.invalid','secret','password'])assert(!serialized.includes(privateValue));
 now+=60001;assert.equal(meter.snapshot().users.length,0);assert.equal(meter.snapshot().total.downBytes,5);
});
