import http from 'node:http';
const origin=new URL(process.env.PUBLIC_ORIGIN||'http://127.0.0.1:18930');
const request=http.get({hostname:'127.0.0.1',port:process.env.PORT||18930,path:'/api/info',headers:{Host:origin.host},timeout:3000},res=>{res.resume();if(res.statusCode!==200)process.exitCode=1;});
request.on('timeout',()=>request.destroy());request.on('error',()=>{process.exitCode=1;});
